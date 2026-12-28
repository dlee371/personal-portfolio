import * as THREE from "three";
import { deltas, directions, entityAt, findPath, isWalkable, directionTo, warpAt, type Point } from "../grid";
import { actionKeys, keyDirections } from "../input";
import type { Direction, EngineOptions, Entity, GameMap, TownEngine, Warp } from "../types";
import { characterModel, type CharacterModel } from "./models";
import { buildMapScene, type MapScene } from "./scenes";

/** Rough lines of resolution on the short side of the screen, for a chunky early-3D look. */
const TARGET_LINES = 540;
const WALK_SPEED = 4;
const RUN_SPEED = 6.8;
const RADIUS = 0.27;
const REACH = 0.85;
const FADE_MS = 240;
const FOV = 30;

const headings: Record<Direction, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

interface Wanderer {
  home: Point;
  from: Point;
  progress: number;
  nextMove: number;
  stride: number;
}

const approach = (value: number, target: number, rate: number, dt: number) =>
  target + (value - target) * Math.exp((-rate * dt) / 1000);

const turnTowards = (angle: number, target: number, rate: number, dt: number) => {
  const difference = Math.atan2(Math.sin(target - angle), Math.cos(target - angle));
  return angle + difference * (1 - Math.exp((-rate * dt) / 1000));
};

/** Closest point of an entity's footprint to a position. */
const nearestPoint = (e: Entity, x: number, z: number) => ({
  x: Math.max(e.x, Math.min(e.x + (e.w ?? 1), x)),
  z: Math.max(e.y, Math.min(e.y + (e.h ?? 1), z)),
});

/**
 * 3D view of the same town data the 2D engine uses. Walking is free rather
 * than tile by tile, but collisions, doors and paths still come from the grid.
 */
export class Engine3D implements TownEngine {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1, 90);
  private readonly sun = new THREE.DirectionalLight("#fff1d6", 2.3);
  private readonly sky = new THREE.HemisphereLight("#eaf4ff", "#b9b48c", 1.75);
  private readonly raycaster = new THREE.Raycaster();
  private readonly bubble: THREE.Sprite;
  private readonly abort = new AbortController();
  private readonly resizeObserver: ResizeObserver;

  private readonly scenes = new Map<string, MapScene>();
  private map!: GameMap;
  private current!: MapScene;

  private readonly model: CharacterModel;
  private readonly player: { x: number; z: number; heading: number; moving: number; stride: number };
  private readonly focus = new THREE.Vector3();
  private readonly wanderers = new Map<string, Wanderer>();
  private readonly npcHeadings = new Map<string, number>();

  private frame = 0;
  private last = 0;
  private time = 0;
  private paused = true;
  private keys: Direction[] = [];
  private touch: Direction | null = null;
  private running = false;
  private path: { x: number; z: number }[] = [];
  private pathTarget: Entity | null = null;
  private hurry = false;
  private stuckMs = 0;
  private fade: { elapsed: number; swapped: boolean; warp: Warp } | null = null;

  constructor(private readonly options: EngineOptions) {
    const { canvas, world } = options;
    // Throws when WebGL is unavailable; the caller falls back to the 2D town.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.normalBias = 0.05;
    const { camera } = this.sun.shadow;
    camera.left = camera.bottom = -17;
    camera.right = camera.top = 17;
    camera.near = 1;
    camera.far = 60;
    this.scene.add(this.sun, this.sun.target, this.sky);

    this.model = characterModel("player");
    this.scene.add(this.model.group);
    this.bubble = createBubble();
    this.scene.add(this.bubble);

    const { start } = world;
    this.player = { x: start.x + 0.5, z: start.y + 0.5, heading: headings[start.facing], moving: 0, stride: 0 };
    this.loadMap(start.map);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement!);

    const { signal } = this.abort;
    window.addEventListener("keydown", this.onKeyDown, { signal });
    window.addEventListener("keyup", this.onKeyUp, { signal });
    window.addEventListener("blur", this.releaseKeys, { signal });
    canvas.addEventListener("pointerdown", this.onPointer, { signal });
    this.frame = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.resizeObserver.disconnect();
    for (const { root } of this.scenes.values()) {
      root.traverse((object) => {
        if (object instanceof THREE.Mesh) object.geometry.dispose();
      });
    }
    this.renderer.dispose();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.releaseKeys();
  }

  setTouchDirection(direction: Direction | null) {
    this.touch = direction;
    if (direction) this.clearPath();
  }

  travel(mapId: string, x: number, y: number) {
    this.clearPath();
    this.fade = { elapsed: 0, swapped: false, warp: { x: 0, y: 0, to: mapId, toX: x, toY: y, facing: "up" } };
  }

  interact() {
    if (this.paused || this.fade) return;
    const target = this.facedEntity();
    if (!target?.interaction) return;
    this.clearPath();
    if (target.sprite.type === "character") {
      this.npcHeadings.set(target.id, Math.atan2(this.player.x - target.x - 0.5, this.player.z - target.y - 0.5));
    }
    this.options.onInteract(target.interaction);
  }

  /* ----------------------------------------------------------------- Input */

  private releaseKeys = () => {
    this.keys = [];
    this.touch = null;
    this.running = false;
  };

  private onKeyDown = (event: KeyboardEvent) => {
    if (this.paused || event.metaKey || event.ctrlKey || event.altKey) return;
    this.running = event.shiftKey;
    const direction = keyDirections[event.code];
    if (direction) {
      event.preventDefault();
      this.clearPath();
      if (!this.keys.includes(direction)) this.keys.push(direction);
      return;
    }
    // Leave Enter and Space alone when a real button or link has focus.
    const onControl = event.target instanceof Element && event.target.closest("a, button");
    if (actionKeys.has(event.code) && !event.repeat && !onControl) {
      event.preventDefault();
      this.interact();
    }
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.running = event.shiftKey;
    const direction = keyDirections[event.code];
    if (direction) this.keys = this.keys.filter((d) => d !== direction);
  };

  /** Click or tap to walk somewhere, enter a building or use a machine. */
  private onPointer = (event: PointerEvent) => {
    if (this.paused || this.fade) return;
    const rect = this.options.canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    );
    this.raycaster.setFromCamera(pointer, this.camera);

    const ground = this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    const hit = this.pickEntity();
    if (hit?.interaction) {
      this.walkTo((p) => directionTo(p, hit) !== undefined && !warpAt(this.map, p.x, p.y), hit);
      return;
    }
    if (hit?.sprite.type === "building") {
      const door = this.map.warps.find(
        (w) => w.x >= hit.x && w.x < hit.x + hit.w! && w.y >= hit.y && w.y < hit.y + hit.h!,
      );
      if (door) return this.walkTo((p) => p.x === door.x && p.y === door.y);
    }
    if (ground) {
      const goal = { x: Math.floor(ground.x), y: Math.floor(ground.z) };
      this.walkTo((p) => p.x === goal.x && p.y === goal.y);
    }
  };

  private pickEntity(): Entity | undefined {
    for (const { object } of this.raycaster.intersectObject(this.current.root, true)) {
      for (let node: THREE.Object3D | null = object; node; node = node.parent) {
        const entity = node.userData.entity as Entity | undefined;
        if (entity?.solid) return entity;
      }
      if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh)) return undefined;
    }
    return undefined;
  }

  private walkTo(isGoal: (p: Point) => boolean, target: Entity | null = null) {
    this.clearPath();
    const from = { x: Math.floor(this.player.x), y: Math.floor(this.player.z) };
    const steps = findPath(this.map, from, isGoal);
    if (!steps) return;
    const at = { ...from };
    // End on the tile centre even when already standing on the right tile.
    this.path = steps.length === 0 ? [{ x: at.x + 0.5, z: at.y + 0.5 }] : [];
    for (const step of steps) {
      at.x += deltas[step].x;
      at.y += deltas[step].y;
      this.path.push({ x: at.x + 0.5, z: at.y + 0.5 });
    }
    this.pathTarget = target;
    this.hurry = steps.length > 8;
  }

  private clearPath() {
    this.path = [];
    this.pathTarget = null;
    this.stuckMs = 0;
  }

  /* ---------------------------------------------------------------- Update */

  private tick = (now: number) => {
    const dt = Math.min(50, now - (this.last || now));
    this.last = now;
    this.time += dt;
    if (this.fade) this.updateFade(dt);
    else if (!this.paused) {
      this.updatePlayer(dt);
      this.updateWanderers(dt);
    } else this.player.moving = approach(this.player.moving, 0, 14, dt);
    this.updateView(dt);
    this.renderer.render(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.tick);
  };

  private fits(x: number, z: number) {
    return [-RADIUS, RADIUS].every((i) =>
      [-RADIUS, RADIUS].every((j) => isWalkable(this.map, Math.floor(x + i), Math.floor(z + j))),
    );
  }

  /** True when the player could walk straight to a point without bumping into anything. */
  private clearLine(to: { x: number; z: number }) {
    const { x, z } = this.player;
    const steps = Math.ceil(Math.hypot(to.x - x, to.z - z) / 0.15);
    for (let i = 1; i <= steps; i++) {
      if (!this.fits(x + ((to.x - x) * i) / steps, z + ((to.z - z) * i) / steps)) return false;
    }
    return true;
  }

  private heldVector() {
    let x = 0;
    let z = 0;
    for (const direction of this.touch ? [this.touch] : this.keys) {
      x += deltas[direction].x;
      z += deltas[direction].y;
    }
    const length = Math.hypot(x, z);
    return length > 0 ? { x: x / length, z: z / length } : null;
  }

  private updatePlayer(dt: number) {
    const { player } = this;
    let move = this.heldVector();
    let limit = Infinity;

    if (!move && this.path.length > 0) {
      // Cut corners where the way is clear, so paths look walked and not ruled.
      while (this.path.length > 1 && this.clearLine(this.path[1])) this.path.shift();
      const next = this.path[0];
      const distance = Math.hypot(next.x - player.x, next.z - player.z);
      if (distance < 0.04) {
        this.path.shift();
        if (this.path.length === 0) return this.arrive();
      } else {
        move = { x: (next.x - player.x) / distance, z: (next.z - player.z) / distance };
        limit = distance;
      }
    }

    if (!move) {
      player.moving = approach(player.moving, 0, 14, dt);
      return;
    }

    const speed = this.running || (this.path.length > 0 && this.hurry) ? RUN_SPEED : WALK_SPEED;
    const distance = Math.min(limit, (speed * dt) / 1000);
    const { x: oldX, z: oldZ } = player;
    if (this.fits(player.x + move.x * distance, player.z)) player.x += move.x * distance;
    if (this.fits(player.x, player.z + move.z * distance)) player.z += move.z * distance;
    const travelled = Math.hypot(player.x - oldX, player.z - oldZ);

    player.heading = turnTowards(player.heading, Math.atan2(move.x, move.z), 16, dt);
    player.moving = approach(player.moving, travelled > 0.001 ? 1 : 0, 14, dt);
    player.stride += travelled;

    // Doors open on touch, without needing to line up perfectly.
    const ahead = { x: Math.floor(player.x), y: Math.floor(player.z + Math.sign(move.z) * (RADIUS + 0.06)) };
    const warp = Math.abs(move.z) > 0.5 ? warpAt(this.map, ahead.x, ahead.y) : undefined;
    if (warp) {
      this.clearPath();
      this.fade = { elapsed: 0, swapped: false, warp };
      return;
    }

    // Give up on a path if something wandered into the way.
    this.stuckMs = this.path.length > 0 && travelled < 0.001 ? this.stuckMs + dt : 0;
    if (this.stuckMs > 500) this.clearPath();
  }

  private arrive() {
    const target = this.pathTarget;
    this.clearPath();
    if (!target) return;
    const at = nearestPoint(target, this.player.x, this.player.z);
    this.player.heading = Math.atan2(at.x - this.player.x, at.z - this.player.z);
    this.interact();
  }

  private updateFade(dt: number) {
    const fade = this.fade!;
    fade.elapsed += dt;
    const half = this.options.reducedMotion ? 0 : FADE_MS;
    if (!fade.swapped && fade.elapsed >= half) {
      fade.swapped = true;
      const { to, toX, toY, facing } = fade.warp;
      Object.assign(this.player, { x: toX + 0.5, z: toY + 0.5, heading: headings[facing], moving: 0 });
      this.loadMap(to);
    }
    if (fade.elapsed >= half * 2) this.fade = null;
    const progress = half ? fade.elapsed / half : 2;
    this.options.canvas.style.opacity = String(Math.min(1, Math.abs(1 - progress)));
  }

  private updateWanderers(dt: number) {
    if (this.options.reducedMotion) return;
    for (const entity of this.map.entities) {
      if (!entity.wander) continue;
      let w = this.wanderers.get(entity.id);
      if (!w) {
        const here = { x: entity.x, y: entity.y };
        w = { home: here, from: here, progress: 1, nextMove: this.time + 1500, stride: 0 };
        this.wanderers.set(entity.id, w);
      }
      if (w.progress < 1) {
        w.progress = Math.min(1, w.progress + dt / 520);
        w.stride += dt / 520;
        continue;
      }
      if (this.time < w.nextMove) continue;
      w.nextMove = this.time + 1400 + Math.random() * 2800;
      const direction = directions[Math.floor(Math.random() * directions.length)];
      const x = entity.x + deltas[direction].x;
      const y = entity.y + deltas[direction].y;
      const tooFar = Math.abs(x - w.home.x) + Math.abs(y - w.home.y) > entity.wander;
      const nearPlayer = Math.abs(x + 0.5 - this.player.x) < 1 && Math.abs(y + 0.5 - this.player.z) < 1;
      if (tooFar || nearPlayer || !isWalkable(this.map, x, y) || warpAt(this.map, x, y)) continue;
      w.from = { x: entity.x, y: entity.y };
      w.progress = 0;
      entity.x = x;
      entity.y = y;
      this.npcHeadings.set(entity.id, headings[direction]);
    }
  }

  private facedEntity(): Entity | undefined {
    const { x, z, heading } = this.player;
    let best: Entity | undefined;
    let bestDistance = REACH;
    for (const entity of this.map.entities) {
      if (!entity.interaction || !entity.solid) continue;
      const at = nearestPoint(entity, x, z);
      const distance = Math.hypot(at.x - x, at.z - z);
      if (distance >= bestDistance) continue;
      const facing = (Math.sin(heading) * (at.x - x) + Math.cos(heading) * (at.z - z)) / (distance || 1);
      if (facing < 0.5) continue;
      // Not through walls or other furniture
      const blocker = entityAt(this.map, Math.floor(x + Math.sin(heading) * 0.6), Math.floor(z + Math.cos(heading) * 0.6));
      if (blocker && blocker !== entity && !blocker.interaction) continue;
      best = entity;
      bestDistance = distance;
    }
    return best;
  }

  private loadMap(id: string) {
    if (this.current) this.scene.remove(this.current.root);
    this.map = this.options.world.maps[id];
    let next = this.scenes.get(id);
    if (!next) {
      next = buildMapScene(this.map);
      this.scenes.set(id, next);
    }
    this.current = next;
    this.scene.add(next.root);

    const outdoors = this.map.style === "town";
    const background = outdoors ? "#a9cf9a" : "#20241f";
    this.scene.background = new THREE.Color(background);
    this.scene.fog = outdoors ? new THREE.Fog(background, 34, 64) : null;
    this.options.onMapChange(this.map);
    this.resize();
    this.focus.copy(this.desiredFocus());
  }

  /* ------------------------------------------------------------------ View */

  private distance = 20;

  private resize() {
    const { canvas } = this.options;
    const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
    if (!width || !height) return;
    // Whole device pixels per drawn pixel, so the blocks stay even on any screen
    const density = window.devicePixelRatio || 1;
    const pixel = Math.max(1, Math.round((Math.min(width, height) * density) / TARGET_LINES)) / density;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.ceil(width / pixel), Math.ceil(height / pixel), false);
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const { w, h, style } = this.map;
    if (style === "town") this.distance = Math.min(31, Math.max(25, 5 / (half * this.camera.aspect)));
    else {
      const fitWidth = (w + 1.4) / 2 / (half * this.camera.aspect);
      const fitHeight = (h + 1.2) / 2 / half;
      this.distance = Math.min(27, Math.max(fitWidth, fitHeight));
    }
  }

  /** Point the camera looks at: the player outdoors, the room itself when it fits indoors. */
  private desiredFocus() {
    const { player, map } = this;
    if (map.style === "town") {
      return new THREE.Vector3(
        THREE.MathUtils.clamp(player.x, 5, map.w - 5),
        0.6,
        THREE.MathUtils.clamp(player.z - 0.6, 5, map.h - 5),
      );
    }
    const visible = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * this.camera.aspect * this.distance;
    const slack = Math.max(0, map.w / 2 + 0.7 - visible);
    const middle = map.w / 2;
    return new THREE.Vector3(THREE.MathUtils.clamp(player.x, middle - slack, middle + slack), 0.7, (map.h + 1.5) / 2);
  }

  private updateView(dt: number) {
    const { player, camera, focus, current, options } = this;
    const time = options.reducedMotion ? 0 : this.time;

    const goal = this.desiredFocus();
    const rate = options.reducedMotion ? 1000 : 7;
    focus.set(approach(focus.x, goal.x, rate, dt), goal.y, approach(focus.z, goal.z, rate, dt));
    const pitch = THREE.MathUtils.degToRad(this.map.style === "town" ? 42 : 48);
    camera.position.set(focus.x, focus.y + Math.sin(pitch) * this.distance, focus.z + Math.cos(pitch) * this.distance);
    camera.lookAt(focus);

    // Shadows follow the view, moving in whole tiles so their edges do not crawl.
    this.sun.target.position.set(Math.round(focus.x), 0, Math.round(focus.z));
    this.sun.position.copy(this.sun.target.position).add(new THREE.Vector3(-9, 20, 11));

    const { group } = this.model;
    group.position.set(player.x, 0, player.z);
    group.rotation.y = player.heading;
    this.model.pose(player.stride, player.moving, time);

    for (const entity of this.map.entities) {
      const character = current.characters.get(entity.id);
      if (!character) continue;
      const w = this.wanderers.get(entity.id);
      const holder = character.group.parent!;
      if (w) {
        holder.position.x = THREE.MathUtils.lerp(w.from.x, entity.x, w.progress) + 0.5;
        holder.position.z = THREE.MathUtils.lerp(w.from.y, entity.y, w.progress) + 0.5;
      }
      const heading = this.npcHeadings.get(entity.id) ?? headings[entity.facing ?? "down"];
      character.group.rotation.y = turnTowards(character.group.rotation.y, heading, 9, dt);
      character.pose(w?.stride ?? 0, w && w.progress < 1 ? 1 : 0, time + entity.x * 300);
    }
    current.animations.forEach((animate) => animate(time));

    // See through a building the player has walked behind.
    for (const { entity, model } of current.buildings) {
      const behind =
        player.x > entity.x - 0.6 && player.x < entity.x + entity.w! + 0.6 && player.z < entity.y + 1 && player.z > entity.y - 3.4;
      const { material } = model;
      material.opacity = approach(material.opacity, behind ? 0.4 : 1, 10, dt);
      const transparent = material.opacity < 0.98;
      if (material.transparent !== transparent) {
        material.transparent = transparent;
        material.needsUpdate = true;
      }
    }

    const target = this.paused || this.fade || player.moving > 0.5 ? undefined : this.facedEntity();
    this.bubble.visible = target !== undefined;
    if (target) {
      const { w = 1, h = 1, sprite } = target;
      const height = sprite.type === "cat" ? 1 : sprite.type === "character" ? 1.65 : sprite.type === "machine" ? 2.1 : 1.7;
      this.bubble.position.set(target.x + w / 2, height + Math.sin(time / 220) * 0.05, target.y + h / 2);
    }

    camera.updateMatrixWorld();
    this.placeLabels();
  }

  /** Move the HTML name plates to where their building or machine is on screen. */
  private placeLabels() {
    const { labelLayer, canvas } = this.options;
    const { labels, style } = this.map;
    const { clientWidth, clientHeight } = canvas;
    labelLayer.style.opacity = this.fade ? "0" : "1";
    const point = new THREE.Vector3();
    labels.forEach((label, i) => {
      const element = labelLayer.children[i] as HTMLElement | undefined;
      if (!element) return;
      if (style === "town") point.set(label.x + 0.5, 3.75, label.y + 2.9);
      else point.set(label.x + 0.5, 1.95, Math.floor(label.y) + 1.5);
      point.project(this.camera);
      const x = ((point.x + 1) / 2) * clientWidth;
      const y = ((1 - point.y) / 2) * clientHeight;
      element.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    });
  }
}

/** Speech bubble that floats over something the player can use. */
function createBubble() {
  const canvas = document.createElement("canvas");
  canvas.width = 26;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#20241f";
  ctx.fillRect(2, 0, 22, 18);
  ctx.fillRect(0, 2, 26, 14);
  ctx.fillRect(10, 18, 6, 4);
  ctx.fillStyle = "#fffdf6";
  ctx.fillRect(2, 2, 22, 14);
  ctx.fillRect(12, 16, 2, 4);
  ctx.fillStyle = "#2f5d4c";
  for (let i = 0; i < 3; i++) ctx.fillRect(5 + i * 6, 7, 4, 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, fog: false }));
  sprite.scale.set(0.72, 0.66, 1);
  sprite.center.set(0.5, 0);
  sprite.renderOrder = 10;
  return sprite;
}
