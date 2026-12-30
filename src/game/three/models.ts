import * as THREE from "three";
import type { BuildingStyle, CharacterLook } from "../types";
import { davidModel, davidOutfits } from "./david";
import { Model } from "./model";

/**
 * Every model in the 3D village, built from primitives in code. The look is a
 * painted wooden toy set: peg-doll people, chunky trim, flat colours.
 * One tile is one unit; models stand on y = 0 and face +z, towards the camera.
 */

export type Animate = (time: number) => void;

const WOOD = "#b98455";
const WOOD_DARK = "#7d5434";
const CREAM = "#fbf3df";
const GOLD = "#dba83c";
const DARK = "#2b302b";

/* ------------------------------------------------------------------- Plants */

export const natureModels: Record<string, () => Model> = {
  tree: () =>
    new Model()
      .peg("#7a5a3e", 0.13, 0.19, 0.75, 0, 0, 0, 6)
      .ball("#4f8a50", 0.66, 0, 1.2, 0)
      .ball("#649f59", 0.46, -0.3, 1.5, 0.14)
      .ball("#76b065", 0.4, 0.25, 1.7, 0.08)
      .ball("#d8604c", 0.09, 0.42, 1.2, 0.48, undefined, 0)
      .ball("#d8604c", 0.09, -0.38, 1.05, 0.52, undefined, 0),
  /** Simpler tree for the forest beyond the town's edge. */
  farTree: () =>
    new Model()
      .peg("#7a5a3e", 0.13, 0.19, 0.75, 0, 0, 0, 4)
      .ball("#4f8a50", 0.7, 0, 1.2, 0, undefined, 0)
      .ball("#649f59", 0.52, 0.05, 1.65, 0.1, undefined, 0),
  pine: () =>
    new Model()
      .peg("#6b4d36", 0.11, 0.16, 0.5, 0, 0, 0, 6)
      .peg("#2f6149", 0.05, 0.72, 0.95, 0, 0.4, 0, 7)
      .peg("#387155", 0.04, 0.56, 0.85, 0, 0.98, 0, 7)
      .peg("#448262", 0, 0.4, 0.75, 0, 1.5, 0, 7),
  bush: () =>
    new Model()
      .ball("#4f8a50", 0.38, -0.12, 0.26, 0)
      .ball("#649f59", 0.32, 0.2, 0.28, 0.06)
      .ball("#f0a29a", 0.07, 0.1, 0.46, 0.3, undefined, 0)
      .ball("#f0a29a", 0.07, -0.25, 0.42, 0.28, undefined, 0)
      .ball("#fbf3df", 0.06, 0.38, 0.34, 0.26, undefined, 0),
  tuft: () =>
    new Model()
      .peg("#6f9f55", 0, 0.05, 0.24, -0.08, 0, 0, 3, { rz: 0.3 })
      .peg("#84b466", 0, 0.05, 0.3, 0, 0, 0.03, 3)
      .peg("#6f9f55", 0, 0.05, 0.22, 0.09, 0, 0, 3, { rz: -0.3 }),
};

export function flowerModel(petal: string) {
  return new Model()
    .peg("#5b8850", 0.02, 0.03, 0.24, 0, 0, 0, 4)
    .ball(petal, 0.11, 0, 0.27, 0, [1, 0.55, 1], 0)
    .ball("#fff3b8", 0.05, 0, 0.33, 0, undefined, 0);
}

/* ---------------------------------------------------------------- Buildings */

interface Palette {
  wall: string;
  base: string;
  roof: [string, string];
  trim: string;
  door: string;
}

const palettes: Record<BuildingStyle, Palette> = {
  guild: { wall: "#b9b1a0", base: "#8a8374", roof: ["#50556c", "#444860"], trim: "#c79a42", door: "#6d4a32" },
  bakery: { wall: "#fbeed2", base: "#dcb98d", roof: ["#dc7f5c", "#cb6d4a"], trim: "#fffaf0", door: "#8a5a38" },
  lab: { wall: "#eef3f0", base: "#9fb4b2", roof: ["#34808a", "#2b6f79"], trim: "#ffffff", door: "#2b6f79" },
  workshop: { wall: "#cf9a68", base: "#8d6a4b", roof: ["#7f9a90", "#70897f"], trim: "#e0ac45", door: "#4b5f57" },
  home: { wall: "#f8efdb", base: "#a59a86", roof: ["#3b745e", "#316450"], trim: "#8a5f3e", door: "#c0604f" },
  library: { wall: "#ebe3d0", base: "#b8ae98", roof: ["#55788a", "#496a7b"], trim: "#ffffff", door: "#6d4a32" },
  post: { wall: "#f3e6ca", base: "#b39d7b", roof: ["#bb5a4c", "#a94d40"], trim: "#4d7080", door: "#4d7080" },
};

/** The four reagents, then two empty wells. */
const wellColors = ["#3b86c0", "#e39a6c", "#a87cc0", "#62ab84", "#d5dfdd", "#d5dfdd"];

export interface BuildingModel {
  group: THREE.Group;
  /** Own copy of the material, so one building can fade without the others. */
  material: THREE.MeshLambertMaterial;
  animate?: Animate;
}

export function buildingModel(style: BuildingStyle, tilesW: number, tilesH: number): BuildingModel {
  const p = palettes[style];
  const m = new Model();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const w = tilesW - 0.7;
  const front = tilesH / 2 - 0.08;
  const back = -tilesH / 2 + 0.9;
  const depth = front - back;
  const mid = (front + back) / 2;
  const wallH = 1.9;
  const rise = style === "guild" ? 2 : style === "workshop" ? 1.2 : 1.55;

  // Walls, plinth and corner posts
  m.box(p.wall, w, wallH, depth, 0, 0, mid);
  m.box(p.base, w + 0.14, 0.24, depth + 0.1, 0, 0, mid);
  m.gable(p.wall, w - 0.1, rise - 0.05, depth, 0, wallH, mid);
  for (const x of [-w / 2, w / 2]) m.box(p.trim, 0.18, wallH, 0.18, x, 0, front - 0.04);

  // Roof: overlapping boards down each side
  const run = depth / 2 + 0.38;
  const angle = Math.atan2(rise, run);
  const boards = 6;
  const length = Math.hypot(rise, run) / boards;
  for (const side of [-1, 1]) {
    for (let i = 0; i < boards; i++) {
      const t = (i + 0.5) / boards;
      m.box(
        p.roof[i % 2],
        w + 0.55,
        0.13,
        length + 0.09,
        0,
        wallH + rise * (1 - t) - 0.08 + 0.05,
        mid + side * run * t,
        {
          rx: side * (angle - 0.07),
        }
      );
    }
  }
  m.box(p.trim, w + 0.65, 0.16, 0.22, 0, wallH + rise - 0.02, mid);
  m.box(p.trim, w + 0.6, 0.12, 0.08, 0, wallH - 0.27, mid + run + 0.02);

  // Door with a step
  m.box(p.trim, 1.06, 1.5, 0.12, 0, 0, front + 0.02);
  m.box(p.door, 0.8, 1.34, 0.12, 0, 0, front + 0.06);
  m.box(p.base, 1.2, 0.08, 0.3, 0, 0, front + 0.1);
  m.ball(GOLD, 0.06, 0.26, 0.66, front + 0.15, undefined, 0);

  // Windows
  const windowX = tilesW >= 9 ? [-3, -1.75, 1.75, 3] : [-2, 2];
  for (const x of windowX) {
    m.box(p.trim, 0.94, 0.94, 0.1, x, 0.6, front + 0.02);
    m.box("#9ed0d6", 0.74, 0.74, 0.1, x, 0.7, front + 0.05);
    m.box("#d8f0ee", 0.2, 0.5, 0.02, x - 0.2, 0.86, front + 0.1);
    m.box(p.trim, 0.07, 0.74, 0.04, x, 0.7, front + 0.1);
    m.box(p.trim, 1.04, 0.09, 0.2, x, 0.54, front + 0.08);
  }

  const group = new THREE.Group();
  const extras: Animate[] = [];
  const roofFront = (t: number) => ({ y: wallH + rise * (1 - t), z: mid + run * t });

  const chimney = (x: number) => {
    const at = roofFront(0.35);
    m.box("#b07a58", 0.55, 1.2, 0.55, x, at.y - 0.4, at.z);
    m.box("#d9b08c", 0.68, 0.16, 0.68, x, at.y + 0.75, at.z);
    const puffs = [0, 1, 2].map(() => {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.2, 0),
        new THREE.MeshLambertMaterial({ color: "#fffaf0", transparent: true })
      );
      group.add(puff);
      return puff;
    });
    extras.push((time) =>
      puffs.forEach((puff, i) => {
        const t = (time / 3600 + i / 3) % 1;
        puff.position.set(x + Math.sin(t * 5 + i) * 0.16, at.y + 1 + t * 1.6, at.z);
        puff.scale.setScalar(0.5 + t * 1.1);
        puff.material.opacity = (1 - t) * 0.85;
      })
    );
  };

  if (style === "guild") {
    // Corner tower, crest and banners
    m.peg(p.wall, 0.8, 0.88, 3.3, -w / 2 + 0.35, 0, front - 0.45, 8);
    m.peg(p.trim, 0.92, 0.92, 0.16, -w / 2 + 0.35, 3.2, front - 0.45, 8);
    m.peg(p.roof[0], 0, 1.08, 1.5, -w / 2 + 0.35, 3.36, front - 0.45, 8);
    m.box("#9ed0d6", 0.3, 0.55, 0.1, -w / 2 + 0.35, 2.2, front + 0.38);
    m.ball(GOLD, 0.11, -w / 2 + 0.35, 4.9, front - 0.45, undefined, 0);
    for (const x of [-1, 1]) {
      m.box(GOLD, 0.62, 0.07, 0.07, x, 1.62, front + 0.12);
      m.box("#93394a", 0.5, 0.95, 0.05, x, 0.66, front + 0.12);
      m.box(GOLD, 0.17, 0.17, 0.05, x, 1.05, front + 0.15, { rz: Math.PI / 4 });
    }
  } else if (style === "bakery") {
    for (let i = 0; i < 12; i++) {
      m.box(i % 2 ? "#fffaf0" : "#d2604c", w / 12, 0.08, 0.7, -w / 2 + (i + 0.5) * (w / 12), 1.42, front + 0.34, {
        rx: 0.42,
      });
    }
    // A very large cookie on the roof
    const at = roofFront(0.5);
    m.peg("#c98d55", 0.78, 0.78, 0.22, 0, at.y + 0.55, at.z + 0.2, 14, { rx: Math.PI / 2 });
    for (const [x, y] of [
      [-0.35, 0.2],
      [0.25, 0.38],
      [0.4, -0.15],
      [-0.1, -0.35],
      [-0.45, -0.22],
      [0.02, 0.04],
    ]) {
      m.ball("#5f3c28", 0.12, x, at.y + 0.66 + y, at.z + 0.32, [1, 1, 0.5], 0);
    }
    chimney(2.2);
  } else if (style === "lab") {
    // A big well plate on the roof, with a pipette working its way along the top
    const at = roofFront(0.5);
    const z = at.z + 0.3;
    m.box("#9fb4b2", 3, 1.5, 0.16, 0, at.y - 0.1, z).box("#ffffff", 2.8, 1.3, 0.18, 0, at.y, z + 0.02);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        const liquid = wellColors[(col * 5 + row * 2) % 6];
        m.peg(liquid, 0.16, 0.16, 0.08, -1.1 + col * 0.44, at.y + 0.2 + row * 0.41, z + 0.12, 10, { rx: Math.PI / 2 });
      }
    }
    for (const x of [-1.62, 1.62]) m.box("#5d6b70", 0.14, 2.5, 0.14, x, at.y - 0.3, z);
    m.box(GOLD, 3.4, 0.14, 0.18, 0, at.y + 2.15, z);
    const pipette = new Model()
      .box("#5d6b70", 0.44, 0.34, 0.36, 0, 0, 0)
      .peg("#ffffff", 0.12, 0.1, 0.3, 0, -0.3, 0, 8)
      .peg("#3b86c0", 0.08, 0.02, 0.24, 0, -0.54, 0, 8)
      .mesh(material);
    group.add(pipette);
    extras.push((time) => {
      pipette.position.set(Math.sin(time / 1500) * 1.1, at.y + 2.02, z + 0.06);
    });
  } else if (style === "workshop") {
    // Skylights, crates and a turning gear
    for (const x of [-2.9, 2.9]) {
      const at = roofFront(0.52);
      m.box(p.trim, 1.5, 0.12, 1, x, at.y + 0.04, at.z, { rx: angle });
      m.box("#bfe3e2", 1.26, 0.12, 0.78, x, at.y + 0.08, at.z + 0.02, { rx: angle });
    }
    m.peg("#5d6b66", 0.2, 0.24, 1.7, -1.4, 2.2, mid - 0.5, 8);
    m.box(p.trim, 0.12, 0.7, 0.12, 0, 2.05, front + 0.25);
    const gear = new Model();
    gear.peg("#e0ac45", 0.52, 0.52, 0.16, 0, -0.08, 0, 12, { rx: Math.PI / 2 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      gear.box("#e0ac45", 0.22, 0.22, 0.16, Math.cos(a) * 0.56, Math.sin(a) * 0.56 - 0.11, 0, { rz: a });
    }
    gear.peg("#6b5122", 0.17, 0.17, 0.2, 0, -0.1, 0, 8, { rx: Math.PI / 2 });
    const spinning = gear.mesh(material);
    spinning.position.set(0, 2.75, front + 0.4);
    group.add(spinning);
    extras.push((time) => {
      spinning.rotation.z = time / 2600;
    });
  } else if (style === "home") {
    for (const x of windowX) {
      m.box(WOOD_DARK, 0.95, 0.2, 0.26, x, 0.36, front + 0.16);
      for (let i = 0; i < 4; i++) {
        m.ball(
          ["#ef8f7a", "#f4cf65", "#fbf3df", "#c3a3dc"][i],
          0.1,
          x - 0.33 + i * 0.22,
          0.62,
          front + 0.18,
          undefined,
          0
        );
      }
    }
    // Dormer with a round window
    m.box(p.wall, 1.1, 0.85, 1.1, 0, 2.15, mid + 1.05);
    m.gable(p.roof[0], 1.4, 0.55, 1.4, 0, 2.95, mid + 1.05);
    m.peg(p.trim, 0.32, 0.32, 0.08, 0, 2.53, mid + 1.62, 10, { rx: Math.PI / 2 });
    m.peg("#9ed0d6", 0.23, 0.23, 0.1, 0, 2.52, mid + 1.64, 10, { rx: Math.PI / 2 });
    chimney(2.1);
  } else if (style === "library") {
    for (const x of [-4, -0.95, 0.95, 4]) {
      m.peg(p.trim, 0.16, 0.19, 1.75, x, 0.1, front + 0.3, 8);
      m.box(p.trim, 0.46, 0.14, 0.46, x, 1.78, front + 0.3);
    }
    // An open book above the door
    const at = roofFront(0.6);
    for (const side of [-1, 1]) {
      m.box("#a94d40", 0.86, 0.1, 1.1, side * 0.42, at.y + 0.42, at.z + 0.15, { rx: 0.95, rz: side * 0.16 });
      m.box("#fffdf6", 0.76, 0.12, 0.98, side * 0.41, at.y + 0.49, at.z + 0.2, { rx: 0.95, rz: side * 0.16 });
    }
  } else {
    // Envelope sign, and a letterbox by the door
    const at = roofFront(0.55);
    m.box("#fffaf0", 1.7, 1.05, 0.14, 0, at.y + 0.12, at.z + 0.25);
    m.box("#4d7080", 1.06, 0.09, 0.05, -0.4, at.y + 0.68, at.z + 0.33, { rz: -0.62 });
    m.box("#4d7080", 1.06, 0.09, 0.05, 0.4, at.y + 0.68, at.z + 0.33, { rz: 0.62 });
    m.box("#4d7080", 0.4, 0.9, 0.34, 1.05, 0, front + 0.22);
    m.peg("#4d7080", 0.2, 0.2, 0.34, 1.05, 0.73, front + 0.22, 10, { rx: Math.PI / 2 });
    m.box(CREAM, 0.26, 0.06, 0.02, 1.05, 0.72, front + 0.4);
  }

  group.add(m.mesh(material));
  return { group, material, animate: (time) => extras.forEach((run2) => run2(time)) };
}

/* --------------------------------------------------------------- Characters */

interface Look {
  hair: string;
  coat: string;
  trim: string;
  legs: string;
  extra?: "baker" | "helmet" | "bun";
}

const looks: Record<Exclude<CharacterLook, "player" | "david">, Look> = {
  guide: { hair: "#a5573a", coat: "#c0604f", trim: "#9e4a3c", legs: "#5b5044", extra: "bun" },
  baker: { hair: "#1f1c20", coat: "#8aa9b8", trim: "#fffaf0", legs: "#6b5846", extra: "baker" },
  knight: { hair: "#8f97a3", coat: "#a1a9b5", trim: "#7b8390", legs: "#5a606b", extra: "helmet" },
};

export interface CharacterModel {
  group: THREE.Group;
  /** `stride` is distance walked; `moving` blends between idling and walking. */
  pose: (stride: number, moving: number, time: number) => void;
}

export function characterModel(look: CharacterLook): CharacterModel {
  if (look === "player" || look === "david") return davidModel(davidOutfits[look]);
  const c = looks[look];
  const skin = "#f3c79f";

  const body = new Model().peg(c.coat, 0.15, 0.27, 0.46, 0, 0.2, 0, 10).peg(c.trim, 0.28, 0.28, 0.07, 0, 0.18, 0, 10);
  body.ball(GOLD, 0.025, 0, 0.5, 0.2, undefined, 0).ball(GOLD, 0.025, 0, 0.38, 0.235, undefined, 0);
  if (c.extra === "baker") body.box("#fffaf0", 0.3, 0.32, 0.04, 0, 0.22, 0.235, { rx: -0.22 });

  const head = new Model()
    .ball(skin, 0.27, 0, 0.88, 0, [1, 0.95, 0.95], 2)
    .ball(c.hair, 0.285, 0, 0.94, -0.055, [1.02, 0.92, 0.95], 2)
    .box(DARK, 0.04, 0.085, 0.03, -0.1, 0.83, 0.235)
    .box(DARK, 0.04, 0.085, 0.03, 0.1, 0.83, 0.235)
    .ball("#eda184", 0.045, -0.165, 0.79, 0.2, [1, 0.6, 0.5], 0)
    .ball("#eda184", 0.045, 0.165, 0.79, 0.2, [1, 0.6, 0.5], 0);
  if (c.extra === "baker") {
    // Long straight hair down the back, with a lock over each shoulder
    head.box(c.hair, 0.36, 0.44, 0.11, 0, 0.46, -0.23, { rx: 0.1 }).box(c.hair, 0.24, 0.07, 0.09, 0, 0.41, -0.25);
    head.box("#443d49", 0.05, 0.34, 0.02, -0.07, 0.54, -0.295, { rx: 0.1 });
    for (const x of [-0.245, 0.245]) head.box(c.hair, 0.075, 0.42, 0.12, x, 0.5, 0.05);
    for (const x of [-0.1, 0.1]) head.box(c.hair, 0.2, 0.07, 0.08, x, 0.985, 0.2, { rz: Math.sign(x) * -0.3 });
    head.peg("#fffaf0", 0.24, 0.22, 0.16, 0, 1.06, -0.02, 10).ball("#fffaf0", 0.28, 0, 1.26, -0.02, [1, 0.6, 1]);
  } else if (c.extra === "helmet") {
    head.peg("#a1a9b5", 0.2, 0.31, 0.22, 0, 1, -0.02, 10).box("#93394a", 0.07, 0.26, 0.36, 0, 1.13, -0.06);
  } else if (c.extra === "bun") {
    head.ball(c.hair, 0.13, 0, 1.24, -0.1);
  }

  const leg = () => limb(c.legs, "#4a3527", 0.075, 0.2);
  const arm = () => limb(c.coat, skin, 0.058, 0.26);
  return assemble({ body: body.mesh(), head: [head.mesh()], legs: [leg(), leg()], arms: [arm(), arm()], hip: 0.24 });
}

/** Rounded peg hanging down from its joint, with a hand or shoe at the end. */
export const limb = (color: string, tip: string, r: number, h: number) =>
  new Model()
    .peg(color, r, r, h, 0, -h, 0, 6)
    .ball(tip, r * 1.25, 0, -h, 0.02, undefined, 0)
    .mesh();

interface Parts {
  body: THREE.Mesh;
  head: THREE.Mesh[];
  legs: THREE.Mesh[];
  arms: THREE.Mesh[];
  hip: number;
}

/** Joins body parts into a figure that can walk. */
export function assemble({ body, head, legs, arms, hip }: Parts): CharacterModel {
  legs.forEach((leg, i) => leg.position.set(i ? 0.1 : -0.1, hip, 0));
  arms.forEach((arm, i) => {
    arm.position.set(i ? 0.19 : -0.19, 0.6, 0);
    arm.rotation.z = i ? 0.42 : -0.42;
  });
  // Chin up a little, so faces show from the high camera
  const neck = new THREE.Group();
  head.forEach((mesh) => mesh.geometry.translate(0, -0.68, 0));
  neck.add(...head);
  neck.position.y = 0.68;
  neck.rotation.x = -0.3;

  const torso = new THREE.Group();
  torso.add(body, neck, ...arms);
  const group = new THREE.Group();
  group.add(torso, ...legs);

  return {
    group,
    pose(stride, moving, time) {
      const swing = Math.sin(stride * 5.2) * moving;
      legs[0].rotation.x = swing * 0.9;
      legs[1].rotation.x = -swing * 0.9;
      arms[0].rotation.x = -swing * 0.9;
      arms[1].rotation.x = swing * 0.9;
      torso.position.y = Math.abs(Math.cos(stride * 5.2)) * 0.06 * moving + Math.sin(time / 520) * 0.008;
      torso.rotation.z = swing * 0.06;
    },
  };
}

export function catModel(): CharacterModel {
  const fur = "#dd9150";
  const body = new Model()
    .box(fur, 0.24, 0.22, 0.46, 0, 0.14, -0.04)
    .ball(fur, 0.17, 0, 0.42, 0.24)
    .peg(fur, 0, 0.065, 0.13, -0.09, 0.52, 0.24, 4)
    .peg(fur, 0, 0.065, 0.13, 0.09, 0.52, 0.24, 4)
    .ball(CREAM, 0.07, 0, 0.37, 0.38, [1, 0.8, 0.6])
    .box(DARK, 0.035, 0.05, 0.02, -0.065, 0.43, 0.39)
    .box(DARK, 0.035, 0.05, 0.02, 0.065, 0.43, 0.39);
  for (const x of [-0.08, 0.08]) for (const z of [-0.2, 0.12]) body.box(CREAM, 0.07, 0.15, 0.07, x, 0, z);
  const tail = new Model().peg(fur, 0.03, 0.045, 0.36, 0, 0, 0, 5).mesh();
  tail.position.set(0, 0.3, -0.26);
  const group = new THREE.Group();
  group.add(body.mesh(), tail);
  return {
    group,
    pose(stride, moving, time) {
      group.children[0].position.y = Math.abs(Math.sin(stride * 7)) * 0.05 * moving;
      tail.rotation.set(-0.35, 0, Math.sin(time / 480) * 0.35);
    },
  };
}

/* ----------------------------------------------------------------- Machines */

export function machineModel(tone: "live" | "building" | "info"): { group: THREE.Group; animate: Animate } {
  const accent = { live: "#357a5c", building: "#d79a2e", info: "#477f96" }[tone];
  const ink = { live: "#8fe8b4", building: "#ffd05f", info: "#b5e6f7" }[tone];
  const paper = { live: "#173d2e", building: "#4a360f", info: "#1c3f50" }[tone];

  const m = new Model()
    .box("#e9e3d3", 0.86, 0.86, 0.66, 0, 0, 0)
    .box("#e9e3d3", 0.86, 0.72, 0.44, 0, 0.82, -0.1)
    .box(accent, 0.92, 0.2, 0.42, 0, 1.52, -0.13)
    .box("#c9c1ad", 0.92, 0.1, 0.72, 0, 0, 0)
    .box("#3a3f3a", 0.74, 0.58, 0.08, 0, 0.9, 0.14, { rx: -0.55 })
    .box("#3a3f3a", 0.36, 0.05, 0.03, 0.14, 0.62, 0.33)
    .box("#fffdf6", 0.24, 0.02, 0.14, 0.14, 0.62, 0.38);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) m.box(j ? accent : "#7c7869", 0.07, 0.06, 0.04, -0.3 + i * 0.11, 0.66 - j * 0.11, 0.33);
  if (tone === "building") {
    for (let i = 0; i < 6; i++)
      m.box(i % 2 ? "#33302a" : "#f0bd3f", 0.86 / 6, 0.14, 0.03, -0.36 + i * (0.86 / 6), 0.2, 0.33);
  } else m.box(accent, 0.86, 0.12, 0.03, 0, 0.2, 0.33);

  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.48), new THREE.MeshBasicMaterial({ map: texture }));
  screen.position.set(0, 1.216, 0.18);
  screen.rotation.x = -0.55;

  let drawn = -1;
  const animate: Animate = (time) => {
    const tick = Math.floor(time / 400) % 6;
    if (tick === drawn) return;
    drawn = tick;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 32, 24);
    ctx.fillStyle = ink;
    [20, 14, 17].forEach((w, i) => i <= tick && ctx.fillRect(4, 4 + i * 5, w, 2));
    if (tick >= 3 && tick % 2) ctx.fillRect(4, 19, 4, 2);
    texture.needsUpdate = true;
  };
  animate(1200);

  const group = new THREE.Group();
  group.add(m.mesh(), screen);
  return { group, animate };
}

/* -------------------------------------------------------------------- Props */

interface PropModel {
  build: (m: Model) => void;
  /** Hung on the back wall instead of standing on the floor. */
  wall?: boolean;
  animate?: (group: THREE.Group) => Animate;
}

const books = ["#c0604f", "#357059", "#dba83c", "#55788a", "#fbf3df", "#93394a"];

export const propModels: Record<string, PropModel> = {
  lamp: {
    build: (m) =>
      m
        .peg(DARK, 0.14, 0.18, 0.12, 0, 0, 0, 8)
        .peg(DARK, 0.045, 0.06, 1.5, 0, 0.1, 0, 6)
        .box("#fff0b5", 0.24, 0.3, 0.24, 0, 1.6, 0)
        .peg(DARK, 0.04, 0.25, 0.16, 0, 1.9, 0, 4, { ry: Math.PI / 4 }),
  },
  bench: {
    build: (m) => {
      for (const x of [-0.36, 0.36]) m.box(DARK, 0.07, 0.3, 0.34, x, 0, 0.05).box(DARK, 0.07, 0.4, 0.06, x, 0.3, -0.13);
      for (const z of [-0.06, 0.08, 0.22]) m.box(WOOD, 0.96, 0.05, 0.12, 0, 0.3, z);
      m.box(WOOD, 0.96, 0.13, 0.05, 0, 0.42, -0.1).box(WOOD, 0.96, 0.13, 0.05, 0, 0.59, -0.1);
    },
  },
  sign: {
    build: (m) =>
      m
        .box(WOOD_DARK, 0.1, 0.95, 0.1)
        .box(WOOD, 0.8, 0.24, 0.07, -0.05, 0.68, 0.06, { rz: 0.04 })
        .box("#cf9a68", 0.7, 0.22, 0.07, 0.08, 0.4, 0.06, { rz: -0.05 })
        .box(WOOD_DARK, 0.5, 0.04, 0.02, -0.05, 0.79, 0.1)
        .box(WOOD_DARK, 0.42, 0.04, 0.02, 0.08, 0.5, 0.1),
  },
  fountain: {
    build: (m) =>
      m
        .peg("#b3ab98", 1.38, 1.42, 0.36, 0, 0, 0, 14)
        .peg("#d9d2c0", 1.42, 1.42, 0.09, 0, 0.36, 0, 14)
        .peg("#7fc4cc", 1.2, 1.2, 0.02, 0, 0.45, 0, 14)
        .peg("#cbc3b0", 0.18, 0.28, 0.85, 0, 0.3, 0, 8)
        .peg("#d9d2c0", 0.6, 0.18, 0.2, 0, 1.05, 0, 10)
        .peg("#a5dbde", 0.5, 0.5, 0.02, 0, 1.25, 0, 10),
    animate: (group) => {
      const drops = Array.from({ length: 14 }, () => {
        const drop = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, 0.13, 0.075),
          new THREE.MeshLambertMaterial({ color: "#d8f3f3" })
        );
        group.add(drop);
        return drop;
      });
      return (time) =>
        drops.forEach((drop, i) => {
          const t = (time / 1100 + i * 0.37) % 1;
          const a = i * 2.4;
          drop.position.set(Math.cos(a) * t * 0.95, 1.3 + t * 1.5 - t * t * 2.3, Math.sin(a) * t * 0.95);
        });
    },
  },
  rug: {
    build: (m) => m.box("#357059", 2.8, 0.03, 1.8).box("#f1e4c4", 2.56, 0.035, 1.56).box("#357059", 2.36, 0.04, 1.36),
  },
  banner: {
    wall: true,
    build: (m) =>
      m
        .box(GOLD, 0.86, 0.08, 0.08, 0, 2.05, 0.06)
        .box("#93394a", 0.7, 1.2, 0.05, 0, 0.88, 0.05)
        .box(GOLD, 0.3, 0.3, 0.05, 0, 1.35, 0.08, { rz: Math.PI / 4 }),
  },
  torch: {
    wall: true,
    build: (m) =>
      m.peg(WOOD_DARK, 0.06, 0.04, 0.4, 0, 1, 0.18, 6, { rx: 0.35 }).peg(GOLD, 0.11, 0.08, 0.1, 0, 1.36, 0.25, 6),
    animate: (group) => {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.34, 6),
        new THREE.MeshBasicMaterial({ color: "#ffb545" })
      );
      flame.position.set(0, 1.62, 0.25);
      group.add(flame);
      return (time) => flame.scale.set(1, 1 + Math.sin(time / 90) * 0.18, 1);
    },
  },
  armor: {
    build: (m) =>
      m
        .box(WOOD_DARK, 0.6, 0.12, 0.5)
        .peg("#7b8390", 0.09, 0.09, 0.42, -0.12, 0.12, 0, 6)
        .peg("#7b8390", 0.09, 0.09, 0.42, 0.12, 0.12, 0, 6)
        .peg("#a1a9b5", 0.26, 0.2, 0.5, 0, 0.52, 0, 8)
        .ball("#a1a9b5", 0.13, -0.29, 0.93, 0)
        .ball("#a1a9b5", 0.13, 0.29, 0.93, 0)
        .peg("#b9c0ca", 0.14, 0.18, 0.32, 0, 1.03, 0, 8)
        .box(DARK, 0.22, 0.05, 0.04, 0, 1.18, 0.15)
        .box("#93394a", 0.05, 0.2, 0.26, 0, 1.33, -0.04),
  },
  table: {
    build: (m) => {
      for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) m.box(WOOD_DARK, 0.09, 0.5, 0.09, x, 0, z);
      m.box(WOOD, 0.96, 0.09, 0.8, 0, 0.5)
        .box(CREAM, 0.6, 0.02, 0.44, 0, 0.59)
        .box("#93394a", 0.3, 0.03, 0.06, 0, 0.59, -0.1);
    },
  },
  crate: {
    build: (m) => {
      m.box(WOOD, 0.8, 0.76, 0.8);
      for (const y of [0, 0.34, 0.68]) m.box(WOOD_DARK, 0.86, 0.09, 0.86, 0, y);
    },
  },
  barrel: {
    build: (m) =>
      m
        .peg(WOOD, 0.36, 0.3, 0.42, 0, 0, 0, 10)
        .peg(WOOD, 0.3, 0.36, 0.42, 0, 0.42, 0, 10)
        .peg("#7b8390", 0.35, 0.34, 0.07, 0, 0.16, 0, 10)
        .peg("#7b8390", 0.34, 0.35, 0.07, 0, 0.62, 0, 10),
  },
  window: {
    wall: true,
    build: (m) =>
      m
        .box("#fffaf0", 1.1, 1.1, 0.08, 0, 0.95, 0.04)
        .box("#a9dbe2", 0.88, 0.88, 0.08, 0, 1.06, 0.06)
        .box("#fffaf0", 0.07, 0.88, 0.04, 0, 1.06, 0.1)
        .box("#fffaf0", 0.88, 0.07, 0.04, 0, 1.46, 0.1)
        .box("#fffaf0", 1.24, 0.09, 0.2, 0, 0.9, 0.08),
  },
  oven: {
    build: (m) => {
      m.box("#ddd5c2", 0.94, 1, 0.8).box("#f1ead9", 0.98, 0.08, 0.84, 0, 1).box(DARK, 0.7, 0.5, 0.04, 0, 0.18, 0.4);
      m.box("#ff9b45", 0.56, 0.34, 0.04, 0, 0.25, 0.42).box("#c79a42", 0.7, 0.05, 0.08, 0, 0.72, 0.43);
      for (const x of [-0.28, 0, 0.28]) m.peg("#7c7869", 0.05, 0.05, 0.05, x, 0.84, 0.42, 6, { rx: Math.PI / 2 });
    },
  },
  counter: {
    build: (m) =>
      m.box(WOOD, 1, 0.7, 0.66).box(WOOD_DARK, 0.84, 0.44, 0.03, 0, 0.13, 0.33).box(CREAM, 1.02, 0.1, 0.8, 0, 0.7),
  },
  cookies: {
    build: (m) => {
      m.box(WOOD, 0.9, 0.6, 0.7).box("#dfe3e4", 0.96, 0.06, 0.8, 0, 0.6);
      for (const [x, z] of [
        [-0.28, -0.18],
        [0, -0.18],
        [0.28, -0.18],
        [-0.28, 0.16],
        [0, 0.16],
        [0.28, 0.16],
      ]) {
        m.peg("#c98d55", 0.12, 0.12, 0.06, x, 0.66, z, 8).ball("#5f3c28", 0.03, x + 0.03, 0.73, z + 0.02, undefined, 0);
      }
    },
  },
  reagents: {
    build: (m) => {
      m.box(WOOD, 1, 0.7, 0.66).box(WOOD_DARK, 0.84, 0.44, 0.03, 0, 0.13, 0.33).box(CREAM, 1.02, 0.1, 0.8, 0, 0.7);
      wellColors.slice(0, 4).forEach((liquid, i) => {
        const x = -0.36 + i * 0.24;
        m.peg(liquid, 0.09, 0.09, 0.24, x, 0.8, 0, 8).peg("#eef6f5", 0.05, 0.09, 0.1, x, 1.04, 0, 8);
        m.peg(DARK, 0.055, 0.055, 0.06, x, 1.14, 0, 8);
      });
    },
  },
  robotarm: {
    build: (m) => {
      m.box("#7fa3a3", 1, 0.62, 0.8).box("#eef3f0", 1.02, 0.08, 0.84, 0, 0.62);
      for (const x of [-0.45, 0.45]) m.box("#5d6b70", 0.08, 0.95, 0.1, x, 0.7, -0.05);
      m.box(GOLD, 1, 0.1, 0.14, 0, 1.6, -0.05).box("#ffffff", 0.7, 0.08, 0.44, 0, 0.7, 0.05);
      for (let i = 0; i < 4; i++) m.peg(wellColors[i], 0.06, 0.06, 0.03, -0.24 + i * 0.16, 0.77, 0.08, 8);
    },
    animate: (group) => {
      const head = new Model()
        .box("#5d6b70", 0.2, 0.26, 0.2)
        .peg("#ffffff", 0.05, 0.04, 0.2, 0, -0.2, 0, 8)
        .peg("#3b86c0", 0.035, 0.01, 0.14, 0, -0.34, 0, 8)
        .mesh();
      group.add(head);
      return (time) => {
        head.position.set(Math.sin(time / 1100) * 0.24, 1.36 + Math.sin(time / 420) * 0.07, 0.08);
      };
    },
  },
  wellplate: {
    build: (m) => {
      m.box(WOOD, 0.9, 0.6, 0.7).box("#ffffff", 0.96, 0.1, 0.76, 0, 0.6);
      for (let x = 0; x < 6; x++) {
        for (let z = 0; z < 4; z++) {
          m.peg(wellColors[(x * 5 + z * 2) % 6], 0.055, 0.055, 0.03, -0.375 + x * 0.15, 0.7, -0.25 + z * 0.17, 8);
        }
      }
    },
  },
  plant: {
    build: (m) => {
      m.peg("#c0604f", 0.25, 0.18, 0.34, 0, 0, 0, 8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        m.ball(
          i % 2 ? "#4f8a50" : "#649f59",
          0.17,
          Math.cos(a) * 0.17,
          0.56 + (i % 3) * 0.13,
          Math.sin(a) * 0.17,
          [0.8, 1.5, 0.8],
          0
        );
      }
    },
  },
  pipes: {
    wall: true,
    build: (m) =>
      m
        .peg("#8f979f", 0.11, 0.11, 2.6, -0.2, 0, 0.14, 8)
        .peg("#8f979f", 0.11, 0.11, 1.2, 0.24, 1.4, 0.14, 8)
        .peg("#8f979f", 0.11, 0.11, 0.44, 0.02, 1.2, 0.14, 8, { rz: Math.PI / 2 })
        .peg(GOLD, 0.16, 0.16, 0.12, -0.2, 0.8, 0.14, 8)
        .peg("#c0604f", 0.16, 0.16, 0.05, -0.2, 1.7, 0.3, 8, { rx: Math.PI / 2 }),
  },
  blueprint: {
    wall: true,
    build: (m) =>
      m
        .box(CREAM, 1.5, 1.05, 0.05, 0, 0.98, 0.03)
        .box("#477f96", 1.38, 0.93, 0.05, 0, 1.04, 0.05)
        .box("#cbeaf5", 0.8, 0.04, 0.02, -0.1, 1.3, 0.08)
        .box("#cbeaf5", 0.04, 0.45, 0.02, -0.5, 1.3, 0.08)
        .box("#cbeaf5", 0.04, 0.45, 0.02, 0.3, 1.3, 0.08)
        .box("#cbeaf5", 0.56, 0.04, 0.02, -0.29, 1.8, 0.08, { rz: 0.4 })
        .box("#cbeaf5", 0.44, 0.04, 0.02, 0.12, 1.8, 0.08, { rz: -0.5 }),
  },
  toolbench: {
    build: (m) => {
      for (const x of [-0.4, 0.4]) m.box(WOOD_DARK, 0.1, 0.56, 0.6, x);
      m.box(WOOD, 1, 0.1, 0.76, 0, 0.56).box("#4d8069", 0.34, 0.05, 0.26, -0.24, 0.66, 0.05);
      m.box(GOLD, 0.08, 0.04, 0.08, -0.24, 0.7, 0.05).peg("#fffdf6", 0.09, 0.08, 0.17, 0.26, 0.66, 0, 8);
    },
  },
  diploma: {
    wall: true,
    build: (m) =>
      m
        .box(WOOD_DARK, 1, 0.76, 0.06, 0, 1.12, 0.03)
        .box("#fffdf6", 0.86, 0.62, 0.05, 0, 1.19, 0.05)
        .box(DARK, 0.5, 0.05, 0.02, 0, 1.62, 0.08)
        .box("#a09a8a", 0.6, 0.03, 0.02, 0, 1.48, 0.08)
        .peg("#c0604f", 0.07, 0.07, 0.03, 0.26, 1.28, 0.08, 8, { rx: Math.PI / 2 }),
  },
  bed: {
    build: (m) =>
      m
        .box(WOOD_DARK, 0.96, 0.3, 1.9)
        .box(WOOD_DARK, 0.96, 0.8, 0.1, 0, 0, -0.92)
        .box("#fffdf6", 0.86, 0.14, 1.76, 0, 0.3)
        .box("#357059", 0.9, 0.16, 1.2, 0, 0.32, 0.3)
        .box("#fbf3df", 0.92, 0.17, 0.2, 0, 0.32, -0.3)
        .ball("#fffdf6", 0.26, 0, 0.5, -0.62, [1.3, 0.45, 0.8]),
  },
  bookshelf: {
    build: (m) => {
      m.box(WOOD_DARK, 0.96, 1.85, 0.12, 0, 0, -0.32);
      for (const x of [-0.46, 0.46]) m.box(WOOD, 0.07, 1.85, 0.44, x, 0, -0.16);
      for (let s = 0; s < 4; s++) {
        m.box(WOOD, 0.96, 0.06, 0.44, 0, s * 0.6, -0.16);
        if (s === 3) continue;
        for (let i = 0; i < 7; i++) {
          m.box(
            books[(i * 5 + s * 2) % 6],
            0.1,
            0.36 + ((i * 3 + s) % 3) * 0.05,
            0.28,
            -0.36 + i * 0.12,
            s * 0.6 + 0.06,
            -0.14
          );
        }
      }
    },
  },
  desk: {
    build: (m) =>
      m
        .box(WOOD, 1, 0.08, 0.72, 0, 0.55)
        .box(WOOD_DARK, 0.3, 0.55, 0.6, -0.33)
        .box(WOOD_DARK, 0.08, 0.55, 0.6, 0.44)
        .box("#e9e3d3", 0.56, 0.46, 0.34, 0, 0.7, -0.12)
        .box("#1c3f50", 0.44, 0.33, 0.03, 0, 0.77, 0.06)
        .box("#b5e6f7", 0.28, 0.04, 0.02, -0.04, 0.97, 0.08)
        .box("#b5e6f7", 0.18, 0.04, 0.02, -0.09, 0.88, 0.08)
        .box("#e9e3d3", 0.5, 0.04, 0.16, 0, 0.63, 0.24),
  },
  pigeonholes: {
    wall: true,
    build: (m) => {
      m.box(WOOD_DARK, 1.6, 1.4, 0.16, 0, 0.8, 0.08);
      for (let x = 0; x < 4; x++) {
        for (let y = 0; y < 4; y++) {
          m.box("#4d3525", 0.33, 0.27, 0.02, -0.57 + x * 0.38, 0.88 + y * 0.33, 0.16);
          if ((x + y * 2) % 3) m.box("#fffdf6", 0.27, 0.12, 0.05, -0.57 + x * 0.38, 0.89 + y * 0.33, 0.17);
        }
      }
    },
  },
};
