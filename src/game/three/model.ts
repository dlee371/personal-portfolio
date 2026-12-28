import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface Turn {
  rx?: number;
  ry?: number;
  rz?: number;
}

/** One matte, flat-shaded material shared by every model; colour lives in the vertices. */
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true });

/**
 * Collects simple coloured shapes and merges them into a single mesh, so a
 * whole building costs one draw call. x and z are centres; y is the bottom of
 * the shape before any rotation (which happens about its middle).
 */
export class Model {
  private parts: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, color: string, x: number, y: number, z: number, turn: Turn = {}) {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.deleteAttribute("uv");
    geometry.rotateX(turn.rx ?? 0).rotateY(turn.ry ?? 0).rotateZ(turn.rz ?? 0).translate(x, y, z);
    geometry.computeVertexNormals();
    const { r, g, b } = new THREE.Color(color);
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.parts.push(geometry);
    return this;
  }

  box(color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, turn?: Turn) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, turn);
  }

  /** Cylinder, cone or tapered peg. */
  peg(color: string, top: number, bottom: number, h: number, x = 0, y = 0, z = 0, sides = 8, turn?: Turn) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z, turn);
  }

  /** Low-poly ball; y is its centre. */
  ball(color: string, radius: number, x = 0, y = 0, z = 0, stretch: [number, number, number] = [1, 1, 1], detail = 1) {
    return this.add(new THREE.IcosahedronGeometry(radius, detail).scale(...stretch), color, x, y, z);
  }

  /** Triangular prism with its ridge running along x. */
  gable(color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
    const shape = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geometry.translate(0, 0, -w / 2).rotateY(Math.PI / 2);
    return this.add(geometry, color, x, y, z);
  }

  geometry() {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return merged;
  }

  mesh(material: THREE.Material = paint) {
    const mesh = new THREE.Mesh(this.geometry(), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}
