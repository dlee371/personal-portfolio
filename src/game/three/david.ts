import * as THREE from "three";
import { Model } from "./model";
import { assemble, limb, type CharacterModel } from "./models";

export type Outfit = "tee" | "hoodie" | "overshirt";

/** What David wears as the player, and at home. */
export const davidOutfits: Record<"player" | "david", Outfit> = { player: "overshirt", david: "tee" };

const SKIN = "#eebd93";
const HAIR = "#2a2627";
const HAIR_LIGHT = "#413b3c";
const TROUSERS = "#3a3d45";
const SHOES = "#ece7dc";

/** Face painted on a canvas and wrapped around the head: softer than building features from blocks. */
let faceMaterial: THREE.MeshLambertMaterial | undefined;
function face() {
  if (faceMaterial) return faceMaterial;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(0.5, 0.5);
  ctx.lineCap = "round";
  const curve = (
    color: string,
    width: number,
    x: number,
    y: number,
    bendX: number,
    bendY: number,
    endX: number,
    endY: number
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(bendX, bendY, endX, endY);
    ctx.stroke();
  };
  for (const side of [-1, 1]) {
    const x = 128 + side * 47;
    curve("#4a3a35", 9, x - 20, 16, x, 8, x + 20, 16);
    // Thin, dark red-brown round frames with clear lenses
    ctx.strokeStyle = "#43201f";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(x, 67, 37, 35, 0, 0, Math.PI * 2);
    ctx.stroke();
    curve("#43201f", 8, x + side * 37, 58, x + side * 44, 54, x + side * 52, 54);
  }
  curve("#43201f", 8, 118, 62, 128, 56, 138, 62);
  curve("#d3946d", 9, 120, 100, 128, 105, 136, 100);
  curve("#9a4c40", 10, 100, 124, 128, 144, 156, 122);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  faceMaterial = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false });
  return faceMaterial;
}

export function davidModel(outfit: Outfit): CharacterModel {
  const shirt = { tee: "#4c6282", hoodie: "#c4c1be", overshirt: "#f1ede4" }[outfit];
  const sleeve = { tee: "#4c6282", hoodie: "#c4c1be", overshirt: "#3f6654" }[outfit];

  // Straight, shirt-shaped torso over visible trousers
  const body = new Model()
    .peg(shirt, 0.155, 0.205, 0.36, 0, 0.3, 0, 12)
    .peg(TROUSERS, 0.19, 0.17, 0.08, 0, 0.24, 0, 12)
    .peg(SKIN, 0.075, 0.085, 0.08, 0, 0.64, 0, 8);
  if (outfit === "tee") {
    body.peg("#3d5070", 0.105, 0.125, 0.035, 0, 0.645, 0, 12);
  } else if (outfit === "hoodie") {
    body.ball("#a9a5a3", 0.18, 0, 0.64, -0.09, [1.05, 0.5, 0.75]);
    body.box("#a9a5a3", 0.21, 0.09, 0.03, 0, 0.33, 0.185, { rx: -0.13 });
    body
      .box("#333c55", 0.17, 0.03, 0.02, 0, 0.52, 0.172, { rx: -0.13 })
      .box("#333c55", 0.14, 0.03, 0.02, 0, 0.465, 0.18, { rx: -0.13 });
  } else {
    // Open green overshirt: two front panels and a back
    for (const side of [-1, 1]) {
      body.box(sleeve, 0.13, 0.37, 0.06, side * 0.125, 0.28, 0.13, { rx: -0.1, ry: side * 0.6 });
      body.box("#345546", 0.06, 0.09, 0.03, side * 0.075, 0.58, 0.14, { rz: side * 0.5 });
    }
    body.peg(sleeve, 0.165, 0.215, 0.36, 0, 0.29, -0.025, 12);
  }

  const head = new Model().ball(SKIN, 0.27, 0, 0.88, 0, [1, 0.97, 0.95], 3);
  for (const side of [-1, 1]) {
    head.ball(SKIN, 0.055, side * 0.268, 0.865, -0.01, [0.6, 1, 0.8]);
    // Eyes are solid, not painted, so they stay crisp at a distance
    head.ball("#1d1615", 0.03, side * 0.087, 0.868, 0.238, [0.85, 1.25, 0.6]);
    head.box(HAIR, 0.03, 0.12, 0.1, side * 0.258, 0.9, -0.03);
  }
  // Short on the sides, full on top, fringe swept across from a side part
  head.ball(HAIR, 0.285, 0, 1.0, -0.075, [1.01, 0.78, 0.92], 2);
  head.ball(HAIR, 0.25, 0, 0.88, -0.08, [1.04, 0.95, 0.86], 2);
  const lock = (color: string, x: number, y: number, z: number, w: number, h: number, rz: number) =>
    head.add(new THREE.IcosahedronGeometry(1, 1).scale(w, h, 0.05), color, x, y, z, { rx: -0.45, rz });
  lock(HAIR, 0.06, 1.085, 0.165, 0.19, 0.055, -0.2);
  lock(HAIR, -0.17, 1.06, 0.12, 0.08, 0.05, 0.75);
  lock(HAIR_LIGHT, 0.0, 1.165, 0.09, 0.13, 0.018, -0.12);
  lock(HAIR_LIGHT, 0.08, 1.125, 0.165, 0.1, 0.014, -0.25);
  // Uneven ends of the fringe, all leaning the way it is combed
  for (const [x, y, z] of [
    [-0.02, 1.052, 0.2],
    [0.05, 1.04, 0.208],
    [0.12, 1.025, 0.195],
    [0.18, 1.0, 0.165],
  ]) {
    lock(HAIR, x, y, z, 0.045, 0.035, -0.7);
  }

  const patch = new THREE.SphereGeometry(0.276, 20, 14, Math.PI / 2 - 0.95, 1.9, 1.08, 1.12);
  patch.scale(1, 0.97, 0.95).translate(0, 0.88, 0);
  const faceMesh = new THREE.Mesh(patch, face());

  const arm = () => {
    if (outfit !== "tee") return limb(sleeve, SKIN, 0.055, 0.27);
    return new Model()
      .peg(sleeve, 0.055, 0.068, 0.13, 0, -0.13, 0, 8)
      .peg(SKIN, 0.042, 0.042, 0.16, 0, -0.26, 0, 6)
      .ball(SKIN, 0.058, 0, -0.27, 0.01)
      .mesh();
  };
  const leg = () =>
    new Model()
      .peg(TROUSERS, 0.08, 0.075, 0.25, 0, -0.23, 0, 8)
      .ball(SHOES, 0.09, 0, -0.245, 0.03, [0.95, 0.6, 1.25])
      .mesh();
  return assemble({
    body: body.mesh(),
    head: [head.mesh(), faceMesh],
    legs: [leg(), leg()],
    arms: [arm(), arm()],
    hip: 0.3,
  });
}
