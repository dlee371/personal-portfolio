import type { Direction, Entity, GameMap } from "./types";

export interface Point {
  x: number;
  y: number;
}

export const deltas: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const directions = Object.keys(deltas) as Direction[];

export const opposite: Record<Direction, Direction> = { up: "down", down: "up", left: "right", right: "left" };

const covers = (e: Entity, x: number, y: number) =>
  x >= e.x && y >= e.y && x < e.x + (e.w ?? 1) && y < e.y + (e.h ?? 1);

export function entityAt(map: GameMap, x: number, y: number): Entity | undefined {
  return map.entities.find((e) => e.solid && covers(e, x, y));
}

export function warpAt(map: GameMap, x: number, y: number) {
  return map.warps.find((w) => w.x === x && w.y === y);
}

export function isWalkable(map: GameMap, x: number, y: number): boolean {
  // Doors sit inside a building's footprint, so they win over the building.
  if (warpAt(map, x, y)) return true;
  const ground = map.ground[y]?.[x];
  if (!ground || ground === "water" || ground === "wall" || ground === "void") return false;
  return !entityAt(map, x, y);
}

/** Shortest walk from `from` to the nearest tile accepted by `isGoal`; null when unreachable. */
export function findPath(map: GameMap, from: Point, isGoal: (p: Point) => boolean): Direction[] | null {
  if (isGoal(from)) return [];
  const key = (p: Point) => p.y * map.w + p.x;
  const cameFrom = new Map<number, { prev: Point; dir: Direction }>();
  const queue: Point[] = [from];
  const seen = new Set([key(from)]);

  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    for (const dir of directions) {
      const next = { x: current.x + deltas[dir].x, y: current.y + deltas[dir].y };
      if (seen.has(key(next)) || !isWalkable(map, next.x, next.y)) continue;
      seen.add(key(next));
      cameFrom.set(key(next), { prev: current, dir });
      if (isGoal(next)) {
        const path: Direction[] = [];
        let step: Point = next;
        while (key(step) !== key(from)) {
          const entry = cameFrom.get(key(step))!;
          path.unshift(entry.dir);
          step = entry.prev;
        }
        return path;
      }
      // Do not route through a doorway on the way to somewhere else.
      if (!warpAt(map, next.x, next.y)) queue.push(next);
    }
  }
  return null;
}

/** Direction from a tile to an entity directly beside it, if there is one. */
export function directionTo(from: Point, entity: Entity): Direction | undefined {
  return directions.find((d) => covers(entity, from.x + deltas[d].x, from.y + deltas[d].y));
}
