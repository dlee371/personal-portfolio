import type { Portrait } from "./types";

export const PORTRAIT_SIZE = 48;

const INK = "#20241f";
const SKIN = "#f3c79f";
const SKIN_DARK = "#dfa67c";
const WHITE = "#fffaf0";

const backdrops: Record<Portrait, string> = {
  david: "#b9d3c0",
  guide: "#f0d9a8",
  baker: "#f3cfc0",
  knight: "#b9bfd0",
  cat: "#cfe0b4",
};

/** Close-up of whoever is speaking, drawn in code like the rest of the town. */
export function drawPortrait(ctx: CanvasRenderingContext2D, who: Portrait) {
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  /** Ellipse filled row by row, so its edge stays pixel-sharp. */
  const oval = (color: string, cx: number, cy: number, rx: number, ry: number) => {
    for (let y = Math.ceil(cy - ry); y < cy + ry; y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5 - cy) / ry) ** 2)));
      box(color, cx - half, y, half * 2, 1);
    }
  };
  const outlined = (color: string, cx: number, cy: number, rx: number, ry: number) => {
    oval(INK, cx, cy, rx + 1, ry + 1);
    oval(color, cx, cy, rx, ry);
  };
  const eyes = (lashes = false) => {
    for (const x of [17, 28]) {
      box(INK, x, 25, 3, 5);
      box(WHITE, x, 25, 1, 2);
    }
    if (lashes) {
      box(INK, 15, 24, 4, 1);
      box(INK, 29, 24, 4, 1);
    }
  };
  const smile = () => {
    oval("#eda184", 14, 32, 2, 1.5);
    oval("#eda184", 34, 32, 2, 1.5);
    box("#8c4436", 21, 33, 1, 1);
    box("#8c4436", 26, 33, 1, 1);
    box("#8c4436", 22, 34, 4, 1);
  };
  const face = () => {
    box(SKIN_DARK, 20, 35, 8, 6);
    outlined(SKIN, 24, 26, 12, 12);
  };

  box(backdrops[who], 0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);

  if (who === "david") {
    const skin = "#eebd93";
    const shade = "#d39d73";
    const hair = "#2a2627";
    const frame = "#5a2f2e";
    outlined("#4c6282", 24, 52, 19, 13);
    box("#3d5070", 18, 40, 12, 3);
    box(shade, 20, 36, 8, 6);
    outlined(hair, 24, 19, 14, 14);
    outlined(skin, 11, 27, 2, 3);
    outlined(skin, 37, 27, 2, 3);
    outlined(skin, 24, 25, 12, 14);
    // Side-parted hair: high at the left temple, fringe combed down to the right
    oval(hair, 24, 12, 14, 7);
    box(hair, 10, 12, 3, 11);
    box(hair, 35, 12, 3, 11);
    box(hair, 13, 15, 2, 4);
    box(hair, 33, 15, 2, 5);
    [1, 2, 1, 3, 2, 3, 2, 4, 3].forEach((h, n) => box(hair, 17 + n * 2, 16, 2, h));
    box("#4b4546", 18, 9, 9, 1);
    box("#4b4546", 25, 11, 7, 1);
    // Brows, eyes and a small nose
    box("#5c4238", 16, 21, 5, 1);
    box("#5c4238", 27, 21, 5, 1);
    for (const x of [18, 28]) {
      box("#2b1f1d", x, 26, 2, 3);
      box("#8d6a58", x - 1, 25, 4, 1);
    }
    box(shade, 23, 31, 3, 1);
    // Thin round frames
    for (const x of [14, 25]) {
      box(frame, x + 2, 23, 5, 1);
      box(frame, x + 2, 31, 5, 1);
      box(frame, x, 25, 1, 5);
      box(frame, x + 8, 25, 1, 5);
      for (const [cx, cy] of [
        [1, 24],
        [7, 24],
        [1, 30],
        [7, 30],
      ])
        box(frame, x + cx, cy, 1, 1);
    }
    box(frame, 23, 26, 2, 1);
    box(frame, 12, 25, 2, 1);
    box(frame, 34, 25, 2, 1);
    // Closed, easy smile
    box("#a85a4b", 18, 32, 1, 1);
    box("#a85a4b", 19, 33, 1, 1);
    box("#a85a4b", 29, 32, 1, 1);
    box("#a85a4b", 20, 34, 8, 1);
    box("#a85a4b", 28, 33, 1, 1);
    box(shade, 22, 36, 4, 1);
  } else if (who === "guide") {
    outlined("#a5573a", 24, 7, 6, 6);
    outlined("#c0604f", 24, 51, 18, 13);
    box("#e0ac45", 23, 43, 2, 2);
    outlined("#a5573a", 24, 21, 14, 14);
    face();
    oval("#a5573a", 18, 16, 8, 5);
    oval("#a5573a", 31, 16, 6, 5);
    box("#c9785a", 16, 13, 7, 1);
    eyes(true);
    smile();
  } else if (who === "baker") {
    // Long black hair behind the shoulders
    outlined("#1f1c20", 24, 26, 17, 20);
    box("#1f1c20", 7, 26, 34, 22);
    outlined("#8aa9b8", 24, 52, 15, 13);
    box(WHITE, 17, 42, 14, 6);
    face();
    oval("#1f1c20", 17, 18, 7, 5);
    oval("#1f1c20", 31, 18, 7, 5);
    box("#1f1c20", 9, 19, 5, 27);
    box("#1f1c20", 34, 19, 5, 27);
    box("#4a4350", 11, 24, 1, 14);
    box("#4a4350", 36, 24, 1, 14);
    eyes(true);
    smile();
    // Chef's hat
    outlined(WHITE, 15, 8, 6, 5);
    outlined(WHITE, 33, 8, 6, 5);
    outlined(WHITE, 24, 6, 8, 5);
    box(INK, 13, 10, 22, 7);
    box(WHITE, 14, 8, 20, 8);
    box("#e2d8c4", 14, 14, 20, 2);
  } else if (who === "knight") {
    box(INK, 21, 0, 6, 12);
    box("#93394a", 22, 0, 4, 12);
    outlined("#a1a9b5", 24, 52, 20, 13);
    outlined("#8f97a3", 24, 25, 15, 16);
    box("#c5cbd4", 15, 14, 7, 2);
    // Open visor
    box(INK, 11, 20, 26, 15);
    box(SKIN, 12, 21, 24, 13);
    eyes();
    box(INK, 15, 23, 6, 1);
    box(INK, 27, 23, 6, 1);
    box("#8c4436", 21, 32, 6, 1);
    box("#6d7480", 11, 35, 26, 2);
  } else {
    const fur = "#dd9150";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 13; i++) {
        const half = Math.ceil(i / 2) + 1;
        box(INK, 24 + side * 11 - half - 1, 5 + i, half * 2 + 2, 1);
        if (i > 1) box(fur, 24 + side * 11 - half, 5 + i, half * 2, 1);
        if (i > 5) box("#f0b9a0", 24 + side * 11 - half + 3, 5 + i, Math.max(0, half * 2 - 6), 1);
      }
    }
    outlined(fur, 24, 52, 14, 12);
    outlined(fur, 24, 27, 17, 14);
    for (const x of [19, 23, 27]) box("#b86f35", x, 14, 2, 5);
    oval("#fbf3df", 24, 34, 8, 5);
    eyes();
    box("#c4685a", 22, 31, 4, 2);
    box(INK, 23, 33, 2, 2);
    box(INK, 20, 35, 3, 1);
    box(INK, 25, 35, 3, 1);
    for (const y of [31, 34]) {
      box(INK, 3, y, 8, 1);
      box(INK, 37, y, 8, 1);
    }
  }
}
