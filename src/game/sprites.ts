import type { BuildingStyle, CharacterLook, Direction, Ground, Sprite } from "./types";

/**
 * All artwork is original and drawn in code: small rectangles on a 16px grid.
 * No image files are loaded.
 */
export const TILE = 16;

type Ctx = CanvasRenderingContext2D;
type Rect = (color: string, x: number, y: number, w?: number, h?: number) => void;

const brush =
  (ctx: Ctx, ox = 0, oy = 0): Rect =>
  (color, x, y, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(ox + x), Math.round(oy + y), w, h);
  };

const INK = "#20241f";
const SHADOW = "rgba(24, 34, 26, 0.22)";

/** Stable pseudo-random value in [0, 1) for a tile. */
export function noise(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/* ------------------------------------------------------------------- Ground */

interface RoomTheme {
  floor: string;
  floorLine: string;
  floorLight: string;
  wall: string;
  wallLine: string;
  trim: string;
  tiled?: boolean;
}

export const roomThemes: Record<BuildingStyle, RoomTheme> = {
  guild: {
    floor: "#575a60",
    floorLine: "#474a50",
    floorLight: "#63666c",
    wall: "#3a3b43",
    wallLine: "#2e2f36",
    trim: "#b48a3c",
    tiled: true,
  },
  bakery: {
    floor: "#ecdfc6",
    floorLine: "#d6c3a0",
    floorLight: "#f6ecd8",
    wall: "#d98f6c",
    wallLine: "#c57c5a",
    trim: "#fff4e0",
    tiled: true,
  },
  lab: {
    floor: "#dfe7e5",
    floorLine: "#c3d0ce",
    floorLight: "#eef4f2",
    wall: "#7fa3a3",
    wallLine: "#6a8e8f",
    trim: "#f8f7f4",
    tiled: true,
  },
  workshop: {
    floor: "#9a8a72",
    floorLine: "#857660",
    floorLight: "#a89980",
    wall: "#5f7268",
    wallLine: "#4f6158",
    trim: "#d9a441",
  },
  home: {
    floor: "#c1925e",
    floorLine: "#a87b4b",
    floorLight: "#cd9f6b",
    wall: "#e6dcc3",
    wallLine: "#d3c7a9",
    trim: "#2f5d4c",
  },
  library: {
    floor: "#8c5f44",
    floorLine: "#774e37",
    floorLight: "#996b4e",
    wall: "#46606a",
    wallLine: "#3a515a",
    trim: "#c9a66b",
  },
  post: {
    floor: "#c9b391",
    floorLine: "#b39c78",
    floorLight: "#d5c1a2",
    wall: "#a65348",
    wallLine: "#92463c",
    trim: "#f1e4c8",
    tiled: true,
  },
};

export function drawGround(
  ctx: Ctx,
  kind: Ground,
  tx: number,
  ty: number,
  style: "town" | BuildingStyle,
  at: (x: number, y: number) => Ground | undefined
) {
  const r = brush(ctx, tx * TILE, ty * TILE);
  const n = noise(tx, ty);

  if (style !== "town") {
    const t = roomThemes[style];
    if (kind === "void") return r("#141714", 0, 0, 16, 16);
    if (kind === "wall") {
      r(t.wall, 0, 0, 16, 16);
      if (at(tx, ty - 1) !== "wall") {
        r(t.trim, 0, 0, 16, 2);
        r(t.wallLine, 0, 2, 16, 1);
      } else {
        r(t.wallLine, 0, 7, 16, 1);
        r(t.wallLine, 7, 8, 1, 6);
        r(t.trim, 0, 14, 16, 2);
      }
      return;
    }
    r(t.floor, 0, 0, 16, 16);
    if (t.tiled) {
      if ((tx + ty) % 2 === 0) r(t.floorLight, 0, 0, 16, 16);
      r(t.floorLine, 0, 15, 16, 1);
      r(t.floorLine, 15, 0, 1, 16);
    } else {
      for (let i = 0; i < 4; i++) {
        r(t.floorLine, 0, i * 4 + 3, 16, 1);
        r(t.floorLine, Math.floor(noise(tx, ty, i) * 15), i * 4, 1, 3);
      }
      if (n > 0.6) r(t.floorLight, 3, 1, 7, 1);
    }
    if (at(tx, ty - 1) === "wall") r("rgba(0,0,0,0.18)", 0, 0, 16, 3);
    if (kind === "mat") {
      r("#2f5d4c", 1, 0, 14, 12);
      r("#4d8069", 2, 1, 12, 10);
      r("#e5ede8", 7, 3, 2, 4);
      r("#e5ede8", 6, 6, 4, 1);
      r("#e5ede8", 7, 7, 2, 1);
    }
    return;
  }

  const grass = () => {
    r("#8db574", 0, 0, 16, 16);
    if (n < 0.3) {
      const x = 2 + Math.floor(noise(tx, ty, 1) * 10);
      const y = 3 + Math.floor(noise(tx, ty, 2) * 9);
      r("#749f60", x, y, 1, 2);
      r("#749f60", x + 2, y - 1, 1, 3);
      r("#a3c787", x + 1, y + 1);
    } else if (n > 0.86) {
      r("#a3c787", 4, 6, 3, 1);
      r("#a3c787", 10, 11, 2, 1);
    }
  };
  const isRoad = (k: Ground | undefined) => k === "path" || k === "plaza";

  if (kind === "grass") return grass();
  if (kind === "flowers") {
    grass();
    const petals = ["#f6f0dc", "#e0866a", "#e9c25d", "#b39ad0"];
    for (let i = 0; i < 3; i++) {
      const x = 2 + i * 5;
      const y = 3 + Math.floor(noise(tx, ty, i + 4) * 9);
      const c = petals[Math.floor(noise(tx, ty, i + 9) * petals.length)];
      r("#5b8850", x, y + 1, 1, 3);
      r(c, x - 1, y, 3, 1);
      r(c, x, y - 1, 1, 3);
      r("#fff7d6", x, y);
    }
    return;
  }
  if (kind === "water") {
    r("#6aa6b0", 0, 0, 16, 16);
    if (at(tx, ty - 1) !== "water") {
      r("#7c6a50", 0, 0, 16, 3);
      r("#4f8792", 0, 3, 16, 2);
    }
    if (at(tx, ty + 1) !== "water") r("#8fc3c6", 0, 14, 16, 2);
    if (at(tx - 1, ty) !== "water") r("#4f8792", 0, 0, 2, 16);
    if (at(tx + 1, ty) !== "water") r("#4f8792", 14, 0, 2, 16);
    return;
  }

  if (kind === "plaza") {
    r("#dcd3bd", 0, 0, 16, 16);
    r("#c5baa0", 0, 7, 16, 1);
    r("#c5baa0", 0, 15, 16, 1);
    r("#c5baa0", 5, 0, 1, 7);
    r("#c5baa0", 12, 8, 1, 7);
    if (n > 0.6) r("#e9e1ce", 7, 2, 4, 3);
  } else {
    r("#e0cda2", 0, 0, 16, 16);
    if (n > 0.5) r("#cdb888", 3 + Math.floor(n * 8), 5, 2, 1);
    if (n < 0.35) r("#ecdcb8", 9, 11, 3, 1);
  }
  // Soft grassy edges where a road meets the lawn
  const edge = "#b7a878";
  if (!isRoad(at(tx, ty - 1))) r(edge, 0, 0, 16, 1);
  if (!isRoad(at(tx, ty + 1))) r(edge, 0, 15, 16, 1);
  if (!isRoad(at(tx - 1, ty))) r(edge, 0, 0, 1, 16);
  if (!isRoad(at(tx + 1, ty))) r(edge, 15, 0, 1, 16);
}

/** Moving glints on water tiles, drawn over the pre-rendered ground. */
export function drawWaterGlint(ctx: Ctx, tx: number, ty: number, time: number) {
  const r = brush(ctx, tx * TILE, ty * TILE);
  const phase = Math.floor(time / 450 + noise(tx, ty) * 8) % 4;
  if (phase === 3) return;
  r("#b5dcd9", 3 + phase * 3, 7, 4, 1);
  r("#8fc3c6", 8 - phase, 11, 3, 1);
}

/* --------------------------------------------------------------- Characters */

interface Look {
  hair: string;
  hairLight: string;
  top: string;
  topDark: string;
  pants: string;
  hat?: "apron" | "helmet";
  glasses?: boolean;
  /** White tee showing under an open overshirt. */
  openShirt?: boolean;
  longHair?: boolean;
}

const looks: Record<CharacterLook, Look> = {
  player: {
    hair: "#262223",
    hairLight: "#413b3c",
    top: "#3f6654",
    topDark: "#345546",
    pants: "#3a3d45",
    glasses: true,
    openShirt: true,
  },
  david: { hair: "#22211f", hairLight: "#3b3936", top: "#4c6282", topDark: "#3d5070", pants: "#3a3d45", glasses: true },
  guide: { hair: "#8c4a2f", hairLight: "#ab6241", top: "#a65348", topDark: "#863f36", pants: "#4c4338" },
  baker: {
    hair: "#211e22",
    hairLight: "#413b45",
    top: "#7f97a3",
    topDark: "#677e89",
    pants: "#5b4a3b",
    hat: "apron",
    longHair: true,
  },
  knight: {
    hair: "#8b9099",
    hairLight: "#b6bbc3",
    top: "#8b9099",
    topDark: "#6d727b",
    pants: "#50545c",
    hat: "helmet",
  },
};

const SKIN = "#eebf95";
const SKIN_DARK = "#d49f76";

/** 16x20 figure whose feet sit on the bottom of its tile. `step` is 0-3. */
function drawCharacter(ctx: Ctx, look: CharacterLook, facing: Direction, step: number) {
  const c = looks[look];
  const flip = facing === "right";
  if (flip) {
    ctx.save();
    ctx.translate(16, 0);
    ctx.scale(-1, 1);
  }
  const bob = step % 2;
  const legs = brush(ctx);
  const r = brush(ctx, 0, bob);

  legs(SHADOW, 3, 18, 10, 2);

  // Legs: alternate which one is lifted
  const side = facing === "left" || facing === "right";
  const lift = step === 1 ? 1 : step === 3 ? 2 : 0;
  if (side) {
    const spread = lift ? 2 : 0;
    legs(c.pants, 6 - spread, 15, 3, 3);
    legs(INK, 5 - spread, 18, 4, 1);
    legs(c.pants, 7 + spread / 2, 15, 3, 3);
    legs(INK, 7 + spread / 2, 18, 3, 1);
  } else {
    legs(c.pants, 5, 15, 3, lift === 1 ? 2 : 3);
    legs(INK, 5, lift === 1 ? 17 : 18, 3, 1);
    legs(c.pants, 8, 15, 3, lift === 2 ? 2 : 3);
    legs(INK, 8, lift === 2 ? 17 : 18, 3, 1);
  }

  // Torso
  r(INK, 3, 10, 10, 6);
  r(c.top, 4, 10, 8, 5);
  r(c.topDark, 4, 14, 8, 1);
  if (side) {
    r(INK, 3, 10, 1, 6);
    r(c.topDark, 7, 11, 3, 3);
    r(SKIN, 7, 14, 2, 1);
  } else {
    r(c.topDark, 3, 11, 1, 3);
    r(c.topDark, 12, 11, 1, 3);
    r(SKIN, 3, 14, 1, 1);
    r(SKIN, 12, 14, 1, 1);
  }
  if (c.hat === "apron" && facing !== "up") r("#fff4e0", 5, 11, 6, 4);

  if (c.openShirt && facing === "down") r("#f1ede4", 7, 10, 2, 5);

  // Head
  r(INK, 3, 1, 10, 9);
  r(INK, 4, 0, 8, 1);
  r(c.hair, 4, 1, 8, 8);
  r(c.hairLight, 5, 1, 4, 1);
  if (facing !== "up") {
    if (side) {
      r(SKIN, 4, 4, 5, 5);
      r(SKIN_DARK, 4, 8, 5, 1);
      r(INK, 5, 5, 1, 2);
      r(c.hair, 8, 4, 1, 2);
    } else {
      r(SKIN, 4, 4, 8, 5);
      r(SKIN_DARK, 4, 8, 8, 1);
      r(c.hair, 4, 4, 1, 2);
      r(c.hair, 11, 4, 1, 2);
      r(INK, 6, 5, 1, 2);
      r(INK, 9, 5, 1, 2);
    }
  }
  if (c.glasses && facing !== "up") {
    // Fringe combed to one side, thin round frames, small smile
    r(SKIN, 4, 3, 3, 3);
    r(c.hair, 7, 4, side ? 2 : 3, 1);
    for (const x of side ? [4] : [4, 9]) {
      r(SKIN, x, 5, 3, 3);
      r("#5f3a37", x + 1, 5, 1, 1);
      r("#5f3a37", x, 6, 1, 1);
      r("#5f3a37", x + 2, 6, 1, 1);
      r(INK, x + 1, 6, 1, 1);
      r(SKIN_DARK, x + 1, 7, 1, 1);
    }
    r("#5f3a37", 7, 6, 2, 1);
    r("#a85a4b", side ? 5 : 7, 8, 2, 1);
  }
  if (c.longHair) {
    if (facing === "up") {
      r(INK, 3, 9, 10, 5);
      r(c.hair, 4, 8, 8, 5);
      r(c.hairLight, 6, 5, 1, 6);
    } else if (side) {
      r(c.hair, 9, 4, 3, 9);
      r(c.hairLight, 10, 5, 1, 5);
    } else {
      r(c.hair, 3, 4, 2, 9);
      r(c.hair, 11, 4, 2, 9);
    }
  }
  if (c.hat === "apron") {
    r("#fff4e0", 4, -2, 8, 4);
    r("#e2d4b8", 4, 1, 8, 1);
  } else if (c.hat === "helmet") {
    r("#b48a3c", 7, -2, 2, 3);
    if (facing === "down") r("#6d727b", 4, 3, 8, 1);
  }
  if (flip) ctx.restore();
}

function drawCat(ctx: Ctx, facing: Direction, time: number) {
  if (facing === "right") {
    ctx.save();
    ctx.translate(16, 0);
    ctx.scale(-1, 1);
  }
  const r = brush(ctx);
  const tail = Math.floor(time / 400) % 2;
  r(SHADOW, 2, 14, 12, 2);
  r("#d0823f", 4, 9, 9, 5);
  r("#d0823f", 13, 6 + tail, 1, 5);
  r("#d0823f", 2, 6, 6, 5);
  r("#d0823f", 2, 4, 1, 2);
  r("#d0823f", 7, 4, 1, 2);
  r(INK, 3, 7, 1, 1);
  r(INK, 6, 7, 1, 1);
  r("#f6f0dc", 4, 9, 2, 2);
  r("#f6f0dc", 4, 14, 2, 1);
  r("#f6f0dc", 10, 14, 2, 1);
  if (facing === "right") ctx.restore();
}

/* ----------------------------------------------------------------- Machines */

function drawMachine(ctx: Ctx, tone: "live" | "building" | "info", time: number) {
  const r = brush(ctx);
  const screen = { live: "#8fe0b0", building: "#f0c25a", info: "#a9d8ea" }[tone];
  const dark = { live: "#1f4a38", building: "#5a4316", info: "#24485a" }[tone];

  r(SHADOW, 0, 24, 16, 2);
  r(INK, 0, 1, 16, 24);
  r("#d9d5c8", 1, 2, 14, 22);
  r("#f1eee3", 1, 2, 14, 1);
  r("#b4af9f", 13, 3, 2, 21);
  // Header light
  r({ live: "#2f5d4c", building: "#a87b22", info: "#3f7084" }[tone], 1, 3, 12, 3);
  if (Math.floor(time / 600) % 2 === 0) r("#ffffff", 11, 4);
  // Screen
  r(INK, 2, 7, 11, 8);
  r(dark, 3, 8, 9, 6);
  const line = Math.floor(time / 350) % 4;
  for (let i = 0; i < 3; i++) if (i <= line) r(screen, 4, 9 + i * 2, [6, 4, 5][i]);
  if (line === 3) r(screen, 10, 13);
  // Keypad and slot
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) r("#7c7869", 3 + i * 2, 17 + j * 2);
  r(INK, 9, 17, 4, 1);
  r("#f8f7f4", 10, 18, 2, 1);
  // Work-in-progress machines wear hazard tape
  if (tone === "building") for (let i = 0; i < 7; i++) r(i % 2 ? INK : "#e9b93f", 1 + i * 2, 22, 2, 2);
  else r("#8d8878", 1, 22, 14, 2);
}

/* -------------------------------------------------------------------- Props */

interface PropArt {
  /** Pixels the art extends above its tile. */
  up: number;
  w?: number;
  h?: number;
  animated?: boolean;
  draw: (r: Rect, time: number) => void;
}

const leafy = (dark: string, mid: string, light: string) => (r: Rect) => {
  r(SHADOW, 1, 25, 14, 3);
  r("#5e4632", 6, 20, 4, 7);
  r("#7a5c42", 7, 20, 1, 6);
  r(dark, 2, 3, 12, 17);
  r(dark, 0, 6, 16, 11);
  r(dark, 4, 1, 8, 2);
  r(mid, 3, 3, 10, 13);
  r(mid, 1, 7, 14, 7);
  r(light, 4, 4, 5, 3);
  r(light, 2, 8, 4, 2);
  r(light, 9, 9, 3, 2);
  r(dark, 10, 6, 2, 1);
  r(dark, 6, 12, 3, 1);
};

const props: Record<string, PropArt> = {
  tree: { up: 12, h: 28, draw: leafy("#33563c", "#4a7a4f", "#6c9c62") },
  pine: {
    up: 14,
    h: 30,
    draw: (r) => {
      r(SHADOW, 2, 27, 12, 3);
      r("#5e4632", 6, 23, 4, 6);
      for (let i = 0; i < 4; i++) {
        const w = 6 + i * 3;
        r("#284a38", 8 - Math.ceil(w / 2), 2 + i * 6, w, 6);
        r("#3c6a4b", 9 - Math.ceil(w / 2), 2 + i * 6, Math.floor(w / 2), 4);
      }
      r("#284a38", 7, 0, 2, 2);
    },
  },
  bush: {
    up: 0,
    draw: (r) => {
      r(SHADOW, 1, 13, 14, 3);
      r("#33563c", 1, 5, 14, 9);
      r("#33563c", 3, 3, 10, 2);
      r("#4a7a4f", 2, 5, 12, 6);
      r("#6c9c62", 4, 5, 4, 2);
      r("#e0866a", 10, 7, 2, 2);
      r("#e0866a", 4, 10, 2, 2);
    },
  },
  lamp: {
    up: 12,
    h: 28,
    draw: (r) => {
      r(SHADOW, 4, 25, 8, 2);
      r(INK, 7, 8, 2, 18);
      r(INK, 5, 24, 6, 2);
      r(INK, 4, 0, 8, 9);
      r("#f3d98b", 5, 2, 6, 6);
      r("#fff7d6", 7, 3, 2, 3);
    },
  },
  bench: {
    up: 0,
    draw: (r) => {
      r(SHADOW, 1, 13, 14, 2);
      r(INK, 2, 9, 2, 5);
      r(INK, 12, 9, 2, 5);
      r("#9a6b43", 0, 3, 16, 3);
      r("#b98455", 0, 7, 16, 3);
      r("#7d5434", 0, 10, 16, 1);
    },
  },
  sign: {
    up: 0,
    draw: (r) => {
      r(SHADOW, 3, 14, 10, 2);
      r("#5e4632", 7, 9, 2, 6);
      r(INK, 1, 1, 14, 9);
      r("#b98455", 2, 2, 12, 7);
      r("#5e4632", 4, 4, 8, 1);
      r("#5e4632", 4, 6, 6, 1);
    },
  },
  fountain: {
    up: 6,
    w: 48,
    h: 38,
    animated: true,
    draw: (r, time) => {
      const f = Math.floor(time / 200) % 3;
      r(SHADOW, 1, 34, 46, 4);
      r("#8d8878", 2, 14, 44, 22);
      r("#c9c3b1", 0, 12, 48, 18);
      r("#e6e1d2", 0, 12, 48, 2);
      r("#4f8792", 3, 15, 42, 12);
      r("#6aa6b0", 4, 17, 40, 9);
      r("#b5dcd9", 7 + f * 2, 20, 6, 1);
      r("#b5dcd9", 33 - f * 2, 23, 6, 1);
      r("#8d8878", 21, 8, 6, 14);
      r("#c9c3b1", 17, 7, 14, 4);
      r("#e6e1d2", 17, 7, 14, 1);
      r("#d7f0ec", 23, 2 + f, 2, 5 - f);
      r("#d7f0ec", 19 - f, 5 + f * 2, 1, 4);
      r("#d7f0ec", 28 + f, 5 + f * 2, 1, 4);
    },
  },
  rug: {
    up: 0,
    w: 48,
    h: 32,
    draw: (r) => {
      r("#2f5d4c", 1, 1, 46, 30);
      r("#e3d5b0", 3, 3, 42, 26);
      r("#2f5d4c", 5, 5, 38, 22);
      for (let i = 0; i < 5; i++) r("#4d8069", 9 + i * 7, 14, 3, 3);
    },
  },
  banner: {
    up: 12,
    h: 26,
    draw: (r) => {
      r("#b48a3c", 2, 1, 12, 2);
      r("#7d2f35", 3, 3, 10, 18);
      r("#9c4047", 4, 3, 3, 18);
      r("#7d2f35", 3, 21, 3, 3);
      r("#7d2f35", 10, 21, 3, 3);
      r("#e9c25d", 7, 8, 2, 8);
      r("#e9c25d", 6, 9, 4, 6);
      r("#e9c25d", 5, 11, 6, 2);
      r("#7d2f35", 7, 11, 2, 2);
    },
  },
  torch: {
    up: 6,
    h: 20,
    animated: true,
    draw: (r, time) => {
      const f = Math.floor(time / 160) % 2;
      r("#5e4632", 7, 8, 2, 8);
      r("#b48a3c", 5, 7, 6, 2);
      r("#d9702f", 5, 2 + f, 6, 5 - f);
      r("#f3c04f", 6, 3, 4, 4);
      r("#fff1b8", 7, 4 + f, 2, 2);
    },
  },
  armor: {
    up: 10,
    h: 26,
    draw: (r) => {
      r(SHADOW, 2, 23, 12, 2);
      r(INK, 3, 0, 10, 24);
      r("#a7acb5", 5, 1, 6, 6);
      r(INK, 5, 4, 6, 1);
      r("#8b9099", 4, 8, 8, 9);
      r("#c9cdd4", 5, 9, 2, 6);
      r("#6d727b", 5, 17, 2, 5);
      r("#6d727b", 9, 17, 2, 5);
      r("#b48a3c", 4, 22, 8, 2);
    },
  },
  table: {
    up: 2,
    h: 18,
    draw: (r) => {
      r(SHADOW, 0, 15, 16, 2);
      r("#5e4632", 1, 10, 2, 7);
      r("#5e4632", 13, 10, 2, 7);
      r("#7d5434", 0, 9, 16, 3);
      r("#b98455", 0, 2, 16, 8);
      r("#f1e4c8", 3, 3, 9, 5);
      r("#7d2f35", 5, 4, 5, 1);
      r("#5e4632", 5, 6, 4, 1);
    },
  },
  crate: {
    up: 2,
    h: 18,
    draw: (r) => {
      r(INK, 0, 1, 16, 17);
      r("#b98455", 1, 2, 14, 15);
      r("#7d5434", 1, 6, 14, 1);
      r("#7d5434", 1, 12, 14, 1);
      r("#d3a06f", 1, 2, 14, 1);
      r("#7d5434", 7, 2, 2, 15);
    },
  },
  barrel: {
    up: 4,
    h: 20,
    draw: (r) => {
      r(INK, 1, 0, 14, 20);
      r("#9a6b43", 2, 1, 12, 18);
      r("#b98455", 4, 1, 4, 18);
      r("#6d727b", 2, 4, 12, 2);
      r("#6d727b", 2, 14, 12, 2);
    },
  },
  window: {
    up: 10,
    h: 24,
    draw: (r) => {
      r("#fff4e0", 0, 3, 16, 14);
      r("#9fd0d8", 2, 5, 12, 10);
      r("#d2ecee", 3, 6, 4, 3);
      r("#fff4e0", 7, 5, 2, 10);
      r("#fff4e0", 2, 9, 12, 1);
      r("#d6c3a0", 0, 17, 16, 2);
    },
  },
  oven: {
    up: 8,
    h: 24,
    animated: true,
    draw: (r, time) => {
      r(INK, 0, 0, 16, 24);
      r("#c5baa0", 1, 1, 14, 22);
      r("#e6e1d2", 1, 1, 14, 2);
      for (let i = 0; i < 3; i++) r("#7c7869", 3 + i * 4, 5, 2, 2);
      r(INK, 2, 9, 12, 10);
      r(Math.floor(time / 300) % 2 ? "#d9702f" : "#e9873f", 3, 10, 10, 8);
      r("#f3c04f", 5, 14, 6, 3);
    },
  },
  counter: {
    up: 4,
    h: 20,
    draw: (r) => {
      r("#7d5434", 0, 7, 16, 13);
      r("#9a6b43", 1, 9, 14, 9);
      r("#f1e4c8", 0, 1, 16, 7);
      r("#d6c3a0", 0, 7, 16, 1);
    },
  },
  cookies: {
    up: 4,
    h: 20,
    draw: (r) => {
      r("#7d5434", 0, 8, 16, 11);
      r("#9a6b43", 1, 10, 14, 8);
      r("#e6e1d2", 0, 2, 16, 7);
      for (const [x, y] of [
        [1, 3],
        [6, 3],
        [11, 3],
        [3, 6],
        [9, 6],
      ]) {
        r("#a8693a", x, y, 4, 2);
        r("#5a3a28", x + 1, y);
      }
    },
  },
  reagents: {
    up: 6,
    h: 22,
    draw: (r) => {
      r("#7d5434", 0, 9, 16, 13);
      r("#9a6b43", 1, 11, 14, 9);
      r("#f1e4c8", 0, 5, 16, 5);
      ["#2f78b0", "#d98a5c", "#9a6bb0", "#5b9f7a"].forEach((liquid, i) => {
        r(INK, i * 4, 1, 4, 7);
        r("#e6f3f0", 1 + i * 4, 1, 2, 6);
        r(liquid, 1 + i * 4, 3, 2, 4);
      });
    },
  },
  robotarm: {
    up: 12,
    h: 28,
    animated: true,
    draw: (r, time) => {
      const x = Math.round(3 + Math.sin(time / 900) * 3);
      r("#6a8e8f", 0, 18, 16, 10);
      r("#dfe7e5", 0, 15, 16, 4);
      r(INK, 0, 0, 2, 16);
      r(INK, 14, 0, 2, 16);
      r("#d9a441", 0, 0, 16, 3);
      r("#50545c", 2 + x, 2, 5, 6);
      r("#c9cdd4", 4 + x, 8, 1, 5);
      r("#2f78b0", 3, 14, 10, 2);
    },
  },
  wellplate: {
    up: 4,
    h: 20,
    draw: (r) => {
      r("#7d5434", 0, 8, 16, 11);
      r("#9a6b43", 1, 10, 14, 8);
      r("#8aa6a6", 0, 0, 16, 9);
      r("#f8f7f4", 1, 1, 14, 7);
      const fill = ["#2f78b0", "#d98a5c", "#9a6bb0", "#5b9f7a", "#c3d0ce", "#c3d0ce"];
      for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) r(fill[(x * 5 + y * 2) % 6], 2 + x * 2, 2 + y * 2);
    },
  },
  plant: {
    up: 8,
    h: 24,
    draw: (r) => {
      r(SHADOW, 3, 22, 10, 2);
      r("#a65348", 4, 15, 8, 8);
      r("#c06a5c", 4, 15, 8, 2);
      r("#33563c", 3, 4, 10, 11);
      r("#4a7a4f", 1, 7, 6, 4);
      r("#4a7a4f", 8, 2, 4, 9);
      r("#6c9c62", 9, 3, 1, 6);
    },
  },
  pipes: {
    up: 12,
    h: 26,
    draw: (r) => {
      r("#8b9099", 2, 0, 4, 26);
      r("#b6bbc3", 3, 0, 1, 26);
      r("#8b9099", 10, 0, 4, 14);
      r("#8b9099", 6, 10, 8, 4);
      r("#b48a3c", 1, 9, 6, 6);
      r("#d9a441", 9, 5, 6, 2);
    },
  },
  blueprint: {
    up: 8,
    h: 20,
    draw: (r) => {
      r("#f1e4c8", 0, 1, 16, 15);
      r("#3f7084", 1, 2, 14, 13);
      r("#a9d8ea", 3, 5, 6, 1);
      r("#a9d8ea", 3, 5, 1, 7);
      r("#a9d8ea", 3, 11, 9, 1);
      r("#a9d8ea", 8, 5, 1, 4);
      r("#a9d8ea", 11, 8, 1, 4);
    },
  },
  toolbench: {
    up: 4,
    w: 16,
    h: 20,
    draw: (r) => {
      r("#5e4632", 1, 9, 2, 11);
      r("#5e4632", 13, 9, 2, 11);
      r("#9a6b43", 0, 2, 16, 8);
      r("#7d5434", 0, 10, 16, 2);
      r("#4d8069", 2, 4, 5, 3);
      r("#e9c25d", 3, 5);
      r("#f8f7f4", 10, 3, 3, 4);
      r("#5a3a28", 10, 3, 3, 1);
    },
  },
  diploma: {
    up: 7,
    h: 18,
    draw: (r) => {
      r("#7d5434", 0, 1, 16, 13);
      r("#fdfcfa", 2, 3, 12, 9);
      r("#3a3a38", 4, 5, 8, 1);
      r("#8d8878", 5, 7, 6, 1);
      r("#7d2f35", 10, 9, 2, 2);
    },
  },
  bed: {
    up: 4,
    h: 36,
    draw: (r) => {
      r(INK, 0, 0, 16, 36);
      r("#7d5434", 1, 1, 14, 34);
      r("#fdfcfa", 2, 5, 12, 8);
      r("#e3e1db", 2, 11, 12, 2);
      r("#2f5d4c", 1, 14, 14, 18);
      r("#4d8069", 1, 14, 14, 3);
    },
  },
  bookshelf: {
    up: 14,
    h: 30,
    draw: (r) => {
      r(INK, 0, 0, 16, 30);
      r("#7d5434", 1, 1, 14, 28);
      const books = ["#a65348", "#2f5d4c", "#d9a441", "#46606a", "#f1e4c8", "#7d2f35"];
      for (let s = 0; s < 3; s++) {
        r("#3d2a1e", 2, 3 + s * 9, 12, 7);
        for (let i = 0; i < 6; i++) {
          const h = 5 + ((i * 3 + s) % 2);
          r(books[(i * 5 + s * 2) % 6], 2 + i * 2, 10 + s * 9 - h, 2, h);
          r("rgba(0,0,0,0.25)", 3 + i * 2, 10 + s * 9 - h, 1, h);
        }
      }
    },
  },
  desk: {
    up: 8,
    h: 24,
    animated: true,
    draw: (r, time) => {
      r("#5e4632", 0, 14, 16, 10);
      r("#7d5434", 1, 16, 14, 6);
      r("#b98455", 0, 11, 16, 4);
      r(INK, 3, 0, 10, 9);
      r("#24485a", 4, 1, 8, 7);
      r("#a9d8ea", 5, 2, 5, 1);
      r("#a9d8ea", 5, 4, Math.floor(time / 500) % 2 ? 3 : 4, 1);
      r(INK, 7, 9, 2, 2);
      r("#d9d5c8", 3, 12, 8, 1);
    },
  },
  pigeonholes: {
    up: 12,
    h: 26,
    draw: (r) => {
      r("#5e4632", 0, 0, 16, 26);
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 3; x++) {
          r("#3d2a1e", 1 + x * 5, 1 + y * 6, 4, 5);
          if ((x + y * 2) % 3 !== 0) r("#fdfcfa", 1 + x * 5, 3 + y * 6, 4, 3);
        }
      }
    },
  },
};

/* ---------------------------------------------------------------- Buildings */

const ROOF_OVERHANG = 10;

interface Facade {
  roof: string;
  roofDark: string;
  roofLight: string;
  wall: string;
  wallDark: string;
  trim: string;
  door: string;
}

const facades: Record<BuildingStyle, Facade> = {
  guild: {
    roof: "#4a4d5c",
    roofDark: "#383a47",
    roofLight: "#5d6172",
    wall: "#a39c8c",
    wallDark: "#8a8374",
    trim: "#b48a3c",
    door: "#5e4632",
  },
  bakery: {
    roof: "#c9714d",
    roofDark: "#a9583a",
    roofLight: "#dd8b66",
    wall: "#f3e6cb",
    wallDark: "#dbcaa7",
    trim: "#fff8e8",
    door: "#7d5434",
  },
  lab: {
    roof: "#2f6f78",
    roofDark: "#235760",
    roofLight: "#4b8f97",
    wall: "#e9efec",
    wallDark: "#c6d2cf",
    trim: "#ffffff",
    door: "#235760",
  },
  workshop: {
    roof: "#7b8f86",
    roofDark: "#62756c",
    roofLight: "#95a79e",
    wall: "#c08c5f",
    wallDark: "#a5744b",
    trim: "#d9a441",
    door: "#46534d",
  },
  home: {
    roof: "#2f5d4c",
    roofDark: "#234739",
    roofLight: "#43795f",
    wall: "#f1e9d6",
    wallDark: "#d8cdb2",
    trim: "#7d5434",
    door: "#a65348",
  },
  library: {
    roof: "#46606a",
    roofDark: "#364c55",
    roofLight: "#5b7883",
    wall: "#ddd5c2",
    wallDark: "#c2b89f",
    trim: "#f8f7f4",
    door: "#5e4632",
  },
  post: {
    roof: "#a65348",
    roofDark: "#863f36",
    roofLight: "#bd695d",
    wall: "#e8dcc0",
    wallDark: "#cfc09c",
    trim: "#46606a",
    door: "#46606a",
  },
};

function drawEmblem(r: Rect, style: BuildingStyle) {
  // 10x8 icon, origin at its top-left
  if (style === "guild") {
    r("#7d2f35", 2, 0, 6, 6);
    r("#7d2f35", 3, 6, 4, 2);
    r("#e9c25d", 4, 1, 2, 4);
    r("#e9c25d", 3, 2, 4, 2);
  } else if (style === "bakery") {
    r("#a8693a", 1, 1, 8, 6);
    r("#a8693a", 2, 0, 6, 8);
    r("#5a3a28", 3, 2, 2, 1);
    r("#5a3a28", 6, 4, 2, 1);
    r("#5a3a28", 3, 5, 1, 1);
  } else if (style === "lab") {
    // Pipette over a row of wells
    r("#50545c", 4, 0, 2, 2);
    r("#8b9099", 4, 2, 2, 2);
    r("#2f78b0", 4, 4, 2, 1);
    r("#235760", 0, 6, 10, 2);
    r("#2f78b0", 1, 6, 2, 1);
    r("#d98a5c", 4, 6, 2, 1);
    r("#9a6bb0", 7, 6, 2, 1);
  } else if (style === "workshop") {
    r("#50545c", 2, 1, 6, 6);
    r("#50545c", 4, 0, 2, 8);
    r("#50545c", 1, 3, 8, 2);
    r("#f1e4c8", 4, 3, 2, 2);
  } else if (style === "home") {
    r("#a65348", 1, 1, 3, 3);
    r("#a65348", 6, 1, 3, 3);
    r("#a65348", 2, 3, 6, 2);
    r("#a65348", 3, 5, 4, 1);
    r("#a65348", 4, 6, 2, 1);
  } else if (style === "library") {
    r("#2f5d4c", 0, 1, 10, 6);
    r("#fdfcfa", 1, 1, 3, 5);
    r("#fdfcfa", 6, 1, 3, 5);
    r("#8d8878", 2, 3, 1, 1);
    r("#8d8878", 7, 3, 1, 1);
  } else {
    r("#46606a", 0, 1, 10, 7);
    r("#fdfcfa", 1, 2, 8, 5);
    r("#46606a", 2, 3, 1, 1);
    r("#46606a", 7, 3, 1, 1);
    r("#46606a", 3, 4, 4, 1);
  }
}

function drawBuilding(ctx: Ctx, style: BuildingStyle, tilesW: number, tilesH: number) {
  const f = facades[style];
  const w = tilesW * TILE;
  const h = tilesH * TILE + ROOF_OVERHANG;
  const wallTop = h - 40;
  const doorX = Math.floor(tilesW / 2) * TILE;
  const r = brush(ctx);

  // Walls
  r(INK, 3, wallTop, w - 6, 40);
  r(f.wall, 4, wallTop, w - 8, 39);
  r(f.wallDark, 4, wallTop, w - 8, 4);
  r(f.wallDark, 4, h - 5, w - 8, 4);
  if (style === "guild") {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < tilesW * 2; x++) {
        if (noise(x, y, 3) > 0.45) r(f.wallDark, 5 + x * 8 - (y % 2) * 3 + 2, wallTop + 7 + y * 6, 5, 1);
      }
    }
  } else if (style === "workshop") {
    for (let x = 12; x < w - 8; x += 8) r(f.wallDark, x, wallTop + 4, 1, 31);
  } else if (style === "library") {
    for (const x of [8, doorX - 12, doorX + 20, w - 16]) {
      r(f.trim, x, wallTop + 4, 8, 34);
      r(f.wallDark, x + 6, wallTop + 4, 2, 34);
      r(f.trim, x - 1, wallTop + 3, 10, 2);
    }
  }

  // Roof
  const roofH = wallTop + 4;
  r(INK, 0, 2, w, roofH);
  r(INK, 4, 0, w - 8, 2);
  r(f.roof, 1, 3, w - 2, roofH - 2);
  r(f.roof, 5, 1, w - 10, 2);
  if (style === "workshop") {
    for (let x = 3; x < w - 2; x += 5) {
      r(f.roofDark, x, 3, 1, roofH - 4);
      r(f.roofLight, x + 1, 3, 1, roofH - 4);
    }
  } else {
    for (let y = 7, row = 0; y < roofH - 2; y += 6, row++) {
      r(f.roofDark, 1, y, w - 2, 1);
      for (let x = 2 + (row % 2) * 4; x < w - 2; x += 8) r(f.roofDark, x, y - 4, 1, 4);
    }
  }
  r(f.roofLight, 5, 1, w - 10, 2);
  r(f.roofDark, 1, roofH - 1, w - 2, 2);
  r(f.trim, 1, roofH + 1, w - 2, 1);

  // Roof features
  if (style === "bakery" || style === "home") {
    r(INK, w - 26, 2, 12, 14);
    r("#a5744b", w - 25, 3, 10, 12);
    r("#c9a27c", w - 26, 2, 12, 3);
  } else if (style === "guild") {
    for (const x of [10, w - 20]) {
      r("#b48a3c", x, 6, 10, 2);
      r("#7d2f35", x + 1, 8, 8, 14);
      r("#9c4047", x + 2, 8, 2, 14);
      r("#e9c25d", x + 4, 12, 2, 5);
    }
  } else if (style === "lab") {
    // Well plates either side of the sign
    const fill = ["#2f78b0", "#d98a5c", "#9a6bb0", "#5b9f7a", "#c6d2cf", "#c6d2cf"];
    for (const x of [8, w - 38]) {
      r(INK, x, 8, 30, 18);
      r("#f8f7f4", x + 1, 9, 28, 16);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 5; i++) r(fill[(i * 5 + j * 2) % 6], x + 3 + i * 5, 11 + j * 5, 3, 3);
    }
  } else if (style === "workshop") {
    for (const x of [14, w - 38]) {
      r(INK, x, 9, 24, 14);
      r("#bfe0e0", x + 1, 10, 22, 12);
      r("#e6f3f0", x + 3, 11, 6, 4);
      r(INK, x + 11, 10, 1, 12);
    }
  }

  // Windows
  const windowY = wallTop + 13;
  const drawWindow = (x: number) => {
    r(INK, x, windowY, 14, 14);
    r(f.trim, x + 1, windowY + 1, 12, 12);
    r("#7fb4bf", x + 2, windowY + 2, 10, 9);
    r("#c5e4e4", x + 3, windowY + 3, 3, 4);
    r(f.trim, x + 6, windowY + 2, 1, 9);
    r(f.trim, x - 1, windowY + 13, 16, 2);
  };
  const windowXs = tilesW >= 9 ? [20, w - 34] : [14, w - 28];
  windowXs.forEach(drawWindow);
  if (style === "home") {
    for (const x of windowXs)
      for (let i = 0; i < 4; i++) r(["#e0866a", "#e9c25d"][i % 2], x + 1 + i * 3, windowY + 12, 2, 2);
  }

  // Door
  r(INK, doorX - 1, h - 23, 18, 23);
  r(f.trim, doorX, h - 22, 16, 22);
  r(f.door, doorX + 2, h - 20, 12, 20);
  r("rgba(0,0,0,0.25)", doorX + 2, h - 20, 12, 3);
  r("#e9c25d", doorX + 11, h - 10, 1, 2);

  // Awning
  if (style === "bakery") {
    for (let x = 6, i = 0; x < w - 8; x += 6, i++) {
      r(i % 2 ? "#fff8e8" : "#a65348", x, wallTop + 5, 6, 6);
      r(i % 2 ? "#dbcaa7" : "#863f36", x + 1, wallTop + 11, 4, 1);
    }
  }

  // Hanging sign over the door
  r(INK, doorX - 1, wallTop - 1, 18, 14);
  r("#f8f1de", doorX, wallTop, 16, 12);
  drawEmblem(brush(ctx, doorX + 3, wallTop + 2), style);
}

/** Smoke rising from chimneys, drawn live above the cached building art. */
export function drawSmoke(ctx: Ctx, style: BuildingStyle, tilesW: number, px: number, py: number, time: number) {
  if (style !== "bakery" && style !== "home") return;
  const x = px + tilesW * TILE - 21;
  const y = py - ROOF_OVERHANG;
  for (let i = 0; i < 3; i++) {
    const t = (((time / 2400 + i / 3) % 1) + 1) % 1;
    const size = 2 + Math.floor(t * 4);
    ctx.fillStyle = `rgba(250, 248, 240, ${(1 - t) * 0.6})`;
    ctx.fillRect(Math.round(x + Math.sin(t * 6 + i) * 3), Math.round(y - t * 22), size, size);
  }
}

/* ------------------------------------------------------------------ Drawing */

const cache = new Map<string, HTMLCanvasElement>();

function cached(key: string, w: number, h: number, draw: (ctx: Ctx) => void): HTMLCanvasElement {
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d")!);
    cache.set(key, canvas);
  }
  return canvas;
}

export interface SpritePose {
  facing?: Direction;
  step?: number;
  time: number;
}

/** Draws a sprite so its footprint starts at pixel (px, py). */
export function drawSprite(ctx: Ctx, sprite: Sprite, px: number, py: number, pose: SpritePose) {
  const { facing = "down", step = 0, time } = pose;
  const live = (up: number, draw: () => void) => {
    ctx.save();
    ctx.translate(px, py - up);
    draw();
    ctx.restore();
  };

  switch (sprite.type) {
    case "character": {
      const { look } = sprite;
      const art = cached(`${look}-${facing}-${step}`, 16, 24, (c) => {
        c.translate(0, 3);
        drawCharacter(c, look, facing, step);
      });
      ctx.drawImage(art, px, py - 7);
      return;
    }
    case "cat":
      return live(0, () => drawCat(ctx, facing, time));
    case "machine":
      return live(10, () => drawMachine(ctx, sprite.tone, time));
    case "building": {
      const { style, w, h } = sprite;
      const art = cached(`building-${style}-${w}x${h}`, w * TILE, h * TILE + ROOF_OVERHANG, (c) =>
        drawBuilding(c, style, w, h)
      );
      ctx.drawImage(art, px, py - ROOF_OVERHANG);
      return;
    }
    case "prop": {
      const art = props[sprite.name];
      if (!art) return;
      if (art.animated) return live(art.up, () => art.draw(brush(ctx), time));
      const image = cached(`prop-${sprite.name}`, art.w ?? 16, art.h ?? 16, (c) => art.draw(brush(c), 0));
      ctx.drawImage(image, px, py - art.up);
    }
  }
}
