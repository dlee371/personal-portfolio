import { deltas, directions, directionTo, entityAt, findPath, isWalkable, opposite, warpAt } from "./grid";
import { actionKeys, keyDirections } from "./input";
import { drawGround, drawSmoke, drawSprite, drawWaterGlint, TILE } from "./sprites";
import type { Direction, EngineOptions, Entity, GameMap, TownEngine, Warp } from "./types";

const WALK_MS = 165;
const RUN_MS = 95;
const FADE_MS = 200;

/** Something standing on the grid that can glide from one tile to the next. */
interface Mover {
  x: number;
  y: number;
  facing: Direction;
  /** Progress of the current step: 1 means standing still. */
  progress: number;
  strides: number;
}

/**
 * Small tile-based engine: one canvas, one animation loop, no React inside.
 * React owns the menus and dialogs, and pauses the engine while they are open.
 */
export class Engine2D implements TownEngine {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly abort = new AbortController();
  private readonly resizeObserver: ResizeObserver;
  private frame = 0;
  private last = 0;
  private time = 0;
  private scale = 3;
  private paused = true;

  private map: GameMap;
  private groundImage!: HTMLCanvasElement;
  private readonly player: Mover;
  private readonly wanderers = new Map<string, Mover & { homeX: number; homeY: number; nextMove: number }>();

  private heldKeys: Direction[] = [];
  private touchDirection: Direction | null = null;
  private running = false;
  private path: Direction[] = [];
  private pathTarget: Entity | null = null;
  private fade: { elapsed: number; swapped: boolean; warp: Warp } | null = null;

  constructor(private readonly options: EngineOptions) {
    this.ctx = options.canvas.getContext("2d")!;
    const { start, maps } = options.world;
    this.map = maps[start.map];
    this.player = { x: start.x, y: start.y, facing: start.facing, progress: 1, strides: 0 };
    this.loadMap(start.map);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(options.canvas.parentElement!);

    const { signal } = this.abort;
    window.addEventListener("keydown", this.onKeyDown, { signal });
    window.addEventListener("keyup", this.onKeyUp, { signal });
    window.addEventListener("blur", this.releaseKeys, { signal });
    options.canvas.addEventListener("pointerdown", this.onPointer, { signal });
    this.frame = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.resizeObserver.disconnect();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) this.releaseKeys();
  }

  setTouchDirection(direction: Direction | null) {
    this.touchDirection = direction;
    if (direction) this.clearPath();
  }

  /** Fast travel: fade out and appear on a tile of another map. */
  travel(mapId: string, x: number, y: number) {
    this.clearPath();
    this.fade = { elapsed: 0, swapped: false, warp: { x: 0, y: 0, to: mapId, toX: x, toY: y, facing: "up" } };
  }

  /** Use whatever the player is facing. */
  interact() {
    if (this.paused || this.fade || this.player.progress < 1) return;
    const target = this.facedEntity();
    if (!target?.interaction) return;
    this.clearPath();
    if (target.sprite.type === "character") target.facing = opposite[this.player.facing];
    this.options.onInteract(target.interaction);
  }

  /* ----------------------------------------------------------------- Input */

  private releaseKeys = () => {
    this.heldKeys = [];
    this.touchDirection = null;
    this.running = false;
  };

  private onKeyDown = (event: KeyboardEvent) => {
    if (this.paused || event.metaKey || event.ctrlKey || event.altKey) return;
    this.running = event.shiftKey;

    const direction = keyDirections[event.code];
    if (direction) {
      event.preventDefault();
      this.clearPath();
      if (!this.heldKeys.includes(direction)) this.heldKeys.push(direction);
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
    if (direction) this.heldKeys = this.heldKeys.filter((d) => d !== direction);
  };

  /** Click or tap to walk somewhere, enter a building or use a machine. */
  private onPointer = (event: PointerEvent) => {
    if (this.paused || this.fade) return;
    const rect = this.options.canvas.getBoundingClientRect();
    const camera = this.camera();
    const x = Math.floor(((event.clientX - rect.left) / this.scale + camera.x) / TILE);
    const y = Math.floor(((event.clientY - rect.top) / this.scale + camera.y) / TILE);

    // Tall sprites overlap the tile above them, so check the one below too.
    const hit = entityAt(this.map, x, y) ?? entityAt(this.map, x, y + 1);

    if (hit?.interaction) {
      const path = findPath(this.map, this.player, (p) => directionTo(p, hit) !== undefined);
      if (path) {
        this.path = path;
        this.pathTarget = hit;
      }
      return;
    }

    let goal = { x, y };
    if (hit?.sprite.type === "building") {
      const door = this.map.warps.find(
        (w) => w.x >= hit.x && w.x < hit.x + hit.w! && w.y >= hit.y && w.y < hit.y + hit.h!,
      );
      if (door) goal = door;
    }
    this.path = findPath(this.map, this.player, (p) => p.x === goal.x && p.y === goal.y) ?? [];
    this.pathTarget = null;
  };

  private clearPath() {
    this.path = [];
    this.pathTarget = null;
  }

  /* ---------------------------------------------------------------- Update */

  private tick = (now: number) => {
    const dt = Math.min(50, now - (this.last || now));
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  };

  private update(dt: number) {
    if (this.fade) return this.updateFade(dt);
    if (this.paused) return;
    this.updateWanderers(dt);

    const { player } = this;
    const stepMs = this.running || this.path.length > 8 ? RUN_MS : WALK_MS;
    let carry = 0;
    if (player.progress < 1) {
      player.progress += dt / stepMs;
      if (player.progress < 1) return;
      carry = player.progress - 1;
      player.progress = 1;
      const warp = warpAt(this.map, player.x, player.y);
      if (warp) {
        this.clearPath();
        this.fade = { elapsed: 0, swapped: false, warp };
        return;
      }
    }

    const direction = this.touchDirection ?? this.heldKeys.at(-1) ?? this.path.shift();
    if (direction) {
      player.facing = direction;
      const x = player.x + deltas[direction].x;
      const y = player.y + deltas[direction].y;
      if (isWalkable(this.map, x, y)) {
        player.x = x;
        player.y = y;
        player.progress = carry;
        player.strides++;
      } else {
        this.clearPath();
      }
    } else if (this.pathTarget) {
      const facing = directionTo(player, this.pathTarget);
      this.pathTarget = null;
      if (facing) {
        player.facing = facing;
        this.interact();
      }
    }
  }

  private updateFade(dt: number) {
    const fade = this.fade!;
    fade.elapsed += dt;
    const half = this.options.reducedMotion ? 0 : FADE_MS;
    if (!fade.swapped && fade.elapsed >= half) {
      fade.swapped = true;
      const { to, toX, toY, facing } = fade.warp;
      Object.assign(this.player, { x: toX, y: toY, facing, progress: 1 });
      this.loadMap(to);
    }
    if (fade.elapsed >= half * 2) this.fade = null;
  }

  private updateWanderers(dt: number) {
    if (this.options.reducedMotion) return;
    for (const entity of this.map.entities) {
      const mover = this.wanderers.get(entity.id);
      if (!mover) continue;
      if (mover.progress < 1) {
        mover.progress = Math.min(1, mover.progress + dt / 320);
        continue;
      }
      if (this.time < mover.nextMove) continue;
      mover.nextMove = this.time + 1200 + Math.random() * 2600;
      const direction = directions[Math.floor(Math.random() * directions.length)];
      const x = entity.x + deltas[direction].x;
      const y = entity.y + deltas[direction].y;
      const tooFar = Math.abs(x - mover.homeX) + Math.abs(y - mover.homeY) > entity.wander!;
      const occupied = x === this.player.x && y === this.player.y;
      if (tooFar || occupied || !isWalkable(this.map, x, y)) continue;
      entity.x = mover.x = x;
      entity.y = mover.y = y;
      mover.facing = direction;
      mover.progress = 0;
      if (direction === "left" || direction === "right") entity.facing = direction;
    }
  }

  private loadMap(id: string) {
    this.map = this.options.world.maps[id];
    const { w, h, ground, style } = this.map;

    this.groundImage = document.createElement("canvas");
    this.groundImage.width = w * TILE;
    this.groundImage.height = h * TILE;
    const ctx = this.groundImage.getContext("2d")!;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) drawGround(ctx, ground[y][x], x, y, style, (i, j) => ground[j]?.[i]);
    }

    for (const e of this.map.entities) {
      if (e.wander && !this.wanderers.has(e.id)) {
        this.wanderers.set(e.id, {
          x: e.x,
          y: e.y,
          homeX: e.x,
          homeY: e.y,
          facing: "left",
          progress: 1,
          strides: 0,
          nextMove: 0,
        });
      }
    }
    this.options.onMapChange(this.map);
    this.resize();
  }

  /* ---------------------------------------------------------------- Render */

  private resize() {
    const { canvas, onScaleChange } = this.options;
    const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
    if (!width || !height) return;
    // Outdoors shows a stretch of town; indoors zooms in until the room fills the view.
    const { style, w, h } = this.map;
    const ideal =
      style === "town"
        ? Math.round(Math.min(width / 400, height / 250))
        : Math.floor(Math.min(width / ((w + 1) * TILE), height / ((h + 2) * TILE)));
    this.scale = Math.max(2, Math.min(6, ideal));
    canvas.width = Math.ceil(width / this.scale);
    canvas.height = Math.ceil(height / this.scale);
    canvas.style.width = `${canvas.width * this.scale}px`;
    canvas.style.height = `${canvas.height * this.scale}px`;
    onScaleChange?.(this.scale);
    this.render();
  }

  private pixelPosition(mover: Mover) {
    const back = (1 - mover.progress) * TILE;
    return {
      x: Math.round(mover.x * TILE - deltas[mover.facing].x * back),
      y: Math.round(mover.y * TILE - deltas[mover.facing].y * back),
    };
  }

  private camera() {
    const { width, height } = this.options.canvas;
    const at = this.pixelPosition(this.player);
    const clamp = (centre: number, view: number, size: number) =>
      size <= view ? Math.round((size - view) / 2) : Math.max(0, Math.min(size - view, Math.round(centre - view / 2)));
    return {
      x: clamp(at.x + TILE / 2, width, this.map.w * TILE),
      y: clamp(at.y + TILE / 2, height, this.map.h * TILE),
    };
  }

  private facedEntity(): Entity | undefined {
    const { x, y, facing } = this.player;
    return entityAt(this.map, x + deltas[facing].x, y + deltas[facing].y);
  }

  private render() {
    const { ctx, map, player } = this;
    const { width, height } = this.options.canvas;
    const time = this.options.reducedMotion ? 0 : this.time;
    const camera = this.camera();

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#141714";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    ctx.drawImage(this.groundImage, 0, 0);

    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const x1 = Math.min(map.w - 1, Math.floor((camera.x + width) / TILE));
    const y1 = Math.min(map.h - 1, Math.floor((camera.y + height) / TILE));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) if (map.ground[y][x] === "water") drawWaterGlint(ctx, x, y, time);
    }

    // Painter's algorithm: flat things first, then everything from back to front.
    const queue: { depth: number; draw: () => void }[] = [];
    for (const entity of map.entities) {
      const { w = 1, h = 1 } = entity;
      if (entity.x + w < x0 - 1 || entity.x > x1 + 1 || entity.y + h < y0 - 1 || entity.y > y1 + 3) continue;
      const mover = this.wanderers.get(entity.id);
      const at = mover ? this.pixelPosition(mover) : { x: entity.x * TILE, y: entity.y * TILE };
      queue.push({
        depth: entity.solid ? at.y + h * TILE : -1,
        draw: () => {
          drawSprite(ctx, entity.sprite, at.x, at.y, { facing: entity.facing, time });
          if (entity.sprite.type === "building") {
            drawSmoke(ctx, entity.sprite.style, entity.sprite.w, at.x, at.y, time);
          }
        },
      });
    }

    const at = this.pixelPosition(player);
    // Two footfalls per pair of tiles, standing pose in between.
    const step = player.progress < 0.6 ? (player.strides % 2 ? 1 : 3) : 0;
    queue.push({
      depth: at.y + TILE + 0.5,
      draw: () => drawSprite(ctx, { type: "character", look: "player" }, at.x, at.y, { facing: player.facing, step, time }),
    });
    queue.sort((a, b) => a.depth - b.depth).forEach((item) => item.draw());

    const target = this.facedEntity();
    if (target?.interaction && player.progress === 1 && !this.paused && !this.fade) this.drawPrompt(target, time);
    ctx.restore();

    if (this.fade) {
      const half = this.options.reducedMotion ? 1 : FADE_MS;
      const { elapsed } = this.fade;
      const alpha = elapsed < half ? elapsed / half : 2 - elapsed / half;
      ctx.fillStyle = `rgba(20, 23, 20, ${Math.max(0, Math.min(1, alpha))})`;
      ctx.fillRect(0, 0, width, height);
    }

    this.options.labelLayer.style.transform = `translate(${-camera.x * this.scale}px, ${-camera.y * this.scale}px)`;
    this.options.labelLayer.style.opacity = this.fade ? "0" : "1";
  }

  /** Small bouncing speech bubble over something the player can use. */
  private drawPrompt(entity: Entity, time: number) {
    const x = Math.round((entity.x + (entity.w ?? 1) / 2) * TILE) - 6;
    const y = entity.y * TILE - 25 + (Math.floor(time / 350) % 2);
    const { ctx } = this;
    ctx.fillStyle = "#20241f";
    ctx.fillRect(x, y, 13, 10);
    ctx.fillRect(x + 5, y + 10, 3, 2);
    ctx.fillStyle = "#fdfcfa";
    ctx.fillRect(x + 1, y + 1, 11, 8);
    ctx.fillStyle = "#2f5d4c";
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 3 + i * 3, y + 4, 2, 2);
  }
}
