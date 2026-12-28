import * as THREE from "three";
import { drawGround, noise, roomThemes, TILE } from "../sprites";
import type { Entity, GameMap } from "../types";
import { Model, paint } from "./model";
import {
  buildingModel,
  catModel,
  characterModel,
  flowerModel,
  machineModel,
  natureModels,
  propModels,
  type Animate,
  type BuildingModel,
  type CharacterModel,
} from "./models";

export interface MapScene {
  root: THREE.Group;
  animations: Animate[];
  characters: Map<string, CharacterModel>;
  buildings: { entity: Entity; model: BuildingModel }[];
}

/** Forest beyond the walkable town, in tiles: as far as the camera can see each way. */
const FOREST = { north: 10, sides: 10, south: 4 };

/** Ground tiles reuse the pixel art from the 2D game as an unfiltered texture. */
function groundTexture(map: GameMap) {
  const canvas = document.createElement("canvas");
  canvas.width = map.w * TILE;
  canvas.height = map.h * TILE;
  const ctx = canvas.getContext("2d")!;
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      drawGround(ctx, map.ground[y][x], x, y, map.style, (i, j) => map.ground[j]?.[i]);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/** Flat ground made of one quad per tile, leaving holes where `skip` says so. */
function groundMesh(map: GameMap, skip: (x: number, y: number) => boolean) {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      if (skip(x, y)) continue;
      for (const [i, j] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
        positions.push(x + i, 0, y + j);
        uvs.push((x + i) / map.w, 1 - (y + j) / map.h);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map: groundTexture(map) }));
  mesh.receiveShadow = true;
  return mesh;
}

interface Spot {
  x: number;
  z: number;
  scale: number;
  turn: number;
}

function scatter(model: Model, spots: Spot[], castShadow: boolean) {
  const mesh = new THREE.InstancedMesh(model.geometry(), paint, spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach((spot, i) => {
    dummy.position.set(spot.x, 0, spot.z);
    dummy.rotation.y = spot.turn;
    dummy.scale.setScalar(spot.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function buildMapScene(map: GameMap): MapScene {
  const root = new THREE.Group();
  const scene: MapScene = { root, animations: [], characters: new Map(), buildings: [] };
  if (map.style === "town") buildOutdoors(map, scene);
  else buildRoomShell(map, scene);

  for (const entity of map.entities) {
    const { sprite, w = 1, h = 1 } = entity;
    if (sprite.type === "prop" && sprite.name in natureModels) continue; // instanced outdoors

    const holder = new THREE.Group();
    holder.position.set(entity.x + w / 2, 0, entity.y + h / 2);
    holder.userData.entity = entity;

    if (sprite.type === "building") {
      const model = buildingModel(sprite.style, sprite.w, sprite.h);
      holder.add(model.group);
      scene.buildings.push({ entity, model });
      if (model.animate) scene.animations.push(model.animate);
    } else if (sprite.type === "character" || sprite.type === "cat") {
      const model = sprite.type === "cat" ? catModel() : characterModel(sprite.look);
      holder.add(model.group);
      scene.characters.set(entity.id, model);
    } else if (sprite.type === "machine") {
      const model = machineModel(sprite.tone);
      holder.add(model.group);
      scene.animations.push(model.animate);
    } else {
      const prop = propModels[sprite.name];
      if (!prop) continue;
      const m = new Model();
      prop.build(m);
      const group = new THREE.Group();
      group.add(m.mesh());
      holder.add(group);
      if (prop.wall) holder.position.z = 2;
      if (prop.animate) scene.animations.push(prop.animate(group));
    }
    root.add(holder);
  }
  return scene;
}

function buildOutdoors(map: GameMap, scene: MapScene) {
  const { root } = scene;
  const isWater = (x: number, y: number) => map.ground[y]?.[x] === "water";
  root.add(groundMesh(map, isWater));

  // Lawn carrying on under the surrounding forest
  const rim = new Model();
  rim.box("#8db574", 30, 0.6, map.h + 60, -15, -0.6, map.h / 2);
  rim.box("#8db574", 30, 0.6, map.h + 60, map.w + 15, -0.6, map.h / 2);
  rim.box("#8db574", map.w, 0.6, 30, map.w / 2, -0.6, -15);
  rim.box("#8db574", map.w, 0.6, 30, map.w / 2, -0.6, map.h + 15);
  const rimMesh = rim.mesh();
  rimMesh.castShadow = false;
  root.add(rimMesh);

  // Sunken pond with a bank, stones, reeds and lily pads
  const banks = new Model();
  const water: [number, number][] = [];
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      if (!isWater(x, y)) continue;
      water.push([x, y]);
      if (!isWater(x, y - 1)) banks.box("#9a7d58", 1, 0.6, 0.06, x + 0.5, -0.6, y + 0.02);
      if (!isWater(x, y + 1)) banks.box("#9a7d58", 1, 0.6, 0.06, x + 0.5, -0.6, y + 0.98);
      if (!isWater(x - 1, y)) banks.box("#9a7d58", 0.06, 0.6, 1, x + 0.02, -0.6, y + 0.5);
      if (!isWater(x + 1, y)) banks.box("#9a7d58", 0.06, 0.6, 1, x + 0.98, -0.6, y + 0.5);
      const edge = !isWater(x, y - 1) || !isWater(x, y + 1) || !isWater(x - 1, y) || !isWater(x + 1, y);
      if (edge) {
        const north = !isWater(x, y - 1) ? 0.08 : !isWater(x, y + 1) ? 0.92 : 0.5;
        const west = !isWater(x - 1, y) ? 0.08 : !isWater(x + 1, y) ? 0.92 : 0.5;
        for (let i = 0; i < 3; i++) {
          const along = 0.18 + i * 0.32;
          const horizontal = north !== 0.5;
          const size = 0.13 + noise(x, y, i) * 0.12;
          banks.ball(["#bcb5a4", "#a59d8b", "#cfc8b8"][i], size, x + (horizontal ? along : west), 0, y + (horizontal ? north : along), [1.2, 0.7, 1.1], 0);
        }
      } else {
        banks.peg("#5f9b58", 0.24, 0.24, 0.03, x + 0.4, -0.2, y + 0.55, 9);
        if (noise(x, y) > 0.4) banks.ball("#f5b8c4", 0.1, x + 0.42, -0.12, y + 0.55, undefined, 0);
      }
    }
  }
  if (water.length > 0) {
    root.add(banks.mesh());
    const surface = new THREE.BufferGeometry();
    surface.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        water.flatMap(([x, y]) => [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].flatMap(([i, j]) => [x + i, -0.2, y + j])),
        3,
      ),
    );
    surface.computeVertexNormals();
    const mesh = new THREE.Mesh(surface, new THREE.MeshLambertMaterial({ color: "#6fbfca" }));
    mesh.receiveShadow = true;
    root.add(mesh);

    const glints = water.map(([x, y], i) => {
      const glint = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.05), new THREE.MeshBasicMaterial({ color: "#d9f4f3" }));
      glint.position.set(x + 0.3 + noise(x, y, 5) * 0.4, -0.19, y + 0.2 + noise(x, y, 6) * 0.6);
      root.add(glint);
      return { glint, offset: i * 1.7, x: glint.position.x };
    });
    scene.animations.push((time) =>
      glints.forEach(({ glint, offset, x }) => {
        glint.scale.x = Math.max(0.01, Math.sin(time / 900 + offset));
        glint.position.x = x + Math.sin(time / 1700 + offset) * 0.12;
      }),
    );
  }

  // Everything that grows, one draw call per kind
  const spots: Record<string, Spot[]> = { tree: [], farTree: [], pine: [], bush: [], tuft: [] };
  const plantSpot = (x: number, y: number): Spot => ({
    x: x + 0.5 + (noise(x, y, 1) - 0.5) * 0.3,
    z: y + 0.5 + (noise(x, y, 2) - 0.5) * 0.3,
    scale: 0.92 + noise(x, y, 3) * 0.3,
    turn: noise(x, y, 4) * Math.PI * 2,
  });
  for (const { x, y, sprite } of map.entities) {
    if (sprite.type === "prop" && sprite.name in spots) spots[sprite.name].push(plantSpot(x, y));
  }
  for (let y = -FOREST.north; y < map.h + FOREST.south; y++) {
    for (let x = -FOREST.sides; x < map.w + FOREST.sides; x++) {
      const inside = x >= 0 && y >= 0 && x < map.w && y < map.h;
      if (!inside && noise(x, y, 7) > 0.35) spots[noise(x, y, 8) > 0.6 ? "pine" : "farTree"].push(plantSpot(x, y));
      if (inside && map.ground[y][x] === "grass" && noise(x, y) < 0.34) spots.tuft.push(plantSpot(x, y));
    }
  }
  for (const [kind, list] of Object.entries(spots)) {
    if (list.length > 0) root.add(scatter(natureModels[kind](), list, kind !== "tuft" && kind !== "farTree"));
  }

  const petals = ["#fbf3df", "#ef8f7a", "#f4cf65", "#c3a3dc"];
  petals.forEach((petal, p) => {
    const list: Spot[] = [];
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (map.ground[y][x] !== "flowers") continue;
        for (let i = 0; i < 5; i++) {
          if (Math.floor(noise(x, y, i + 20) * petals.length) !== p) continue;
          list.push({ x: x + noise(x, y, i + 30), z: y + noise(x, y, i + 40), scale: 0.85 + noise(x, y, i) * 0.5, turn: 0 });
        }
      }
    }
    if (list.length > 0) root.add(scatter(flowerModel(petal), list, false));
  });
}

/** Doll's-house room: floor, back wall and two side walls, open towards the camera. */
function buildRoomShell(map: GameMap, { root }: MapScene) {
  const theme = roomThemes[map.style as keyof typeof roomThemes];
  const h = map.h - 1;
  root.add(groundMesh(map, (x, y) => ["void", "wall"].includes(map.ground[y][x])));

  const m = new Model();
  const height = 2.6;
  const sideDepth = h - 1.8;
  m.box(theme.wall, map.w + 0.4, height, 0.2, map.w / 2, 0, 1.9);
  m.box(theme.wallLine, map.w, 0.75, 0.04, map.w / 2, 0, 2.01);
  m.box(theme.trim, map.w, 0.08, 0.08, map.w / 2, 0.75, 2.02);
  m.box(theme.trim, map.w, 0.14, 0.07, map.w / 2, 0, 2.03);
  m.box(theme.trim, map.w + 0.4, 0.12, 0.3, map.w / 2, height, 1.9);
  for (const x of [-0.1, map.w + 0.1]) {
    m.box(theme.wall, 0.2, height, sideDepth, x, 0, 1.8 + sideDepth / 2);
    m.box(theme.trim, 0.3, 0.12, sideDepth, x, height, 1.8 + sideDepth / 2);
  }
  // Floor slab, so the room reads as a solid object
  m.box(theme.wallLine, map.w + 0.4, 0.35, h - 1.75, map.w / 2, -0.36, 1.75 + (h - 1.75) / 2);
  m.box(theme.wallLine, 1.1, 0.35, 1, map.w / 2, -0.36, h + 0.5);
  const mesh = m.mesh();
  root.add(mesh);
}
