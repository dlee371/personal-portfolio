export type Direction = "up" | "down" | "left" | "right";

/** What happens when the player presses the action button on something. */
export type Interaction =
  | { kind: "dialogue"; speaker?: string; portrait?: Portrait; pages: string[] }
  | { kind: "project"; slug: string }
  | { kind: "about" }
  | { kind: "skills" }
  | { kind: "contact" };

/** Characters and animals with a close-up in the dialogue box. */
export type Portrait = "david" | "guide" | "baker" | "knight" | "cat";

export type Ground = "grass" | "flowers" | "path" | "plaza" | "water" | "floor" | "wall" | "mat" | "void";

export type BuildingStyle = "guild" | "bakery" | "lab" | "workshop" | "home" | "library" | "post";

export type CharacterLook = "player" | "david" | "guide" | "baker" | "knight";

export type Sprite =
  | { type: "prop"; name: string }
  | { type: "machine"; tone: "live" | "building" | "info" }
  | { type: "character"; look: CharacterLook }
  | { type: "cat" }
  | { type: "building"; style: BuildingStyle; w: number; h: number };

export interface Entity {
  id: string;
  x: number;
  y: number;
  /** Footprint in tiles, 1x1 unless set. */
  w?: number;
  h?: number;
  solid: boolean;
  sprite: Sprite;
  interaction?: Interaction;
  facing?: Direction;
  /** Strolls within this many tiles of its starting point. */
  wander?: number;
}

export interface Warp {
  x: number;
  y: number;
  to: string;
  toX: number;
  toY: number;
  facing: Direction;
}

export interface MapLabel {
  /** Tile the label is centred on. */
  x: number;
  y: number;
  title: string;
  note?: string;
}

export interface GameMap {
  id: string;
  name: string;
  w: number;
  h: number;
  style: "town" | BuildingStyle;
  ground: Ground[][];
  entities: Entity[];
  warps: Warp[];
  labels: MapLabel[];
}

export interface Destination {
  id: string;
  name: string;
  detail: string;
  map: string;
  x: number;
  y: number;
}

export interface World {
  maps: Record<string, GameMap>;
  start: { map: string; x: number; y: number; facing: Direction };
  destinations: Destination[];
}

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  /** HTML layer for crisp text labels; the engine keeps it lined up with the view. */
  labelLayer: HTMLElement;
  world: World;
  reducedMotion: boolean;
  onInteract: (interaction: Interaction) => void;
  onMapChange: (map: GameMap) => void;
  /** Screen pixels per art pixel. Only the 2D engine reports this. */
  onScaleChange?: (scale: number) => void;
}

/** What the page needs from a town renderer, 2D or 3D. */
export interface TownEngine {
  destroy(): void;
  setPaused(paused: boolean): void;
  setTouchDirection(direction: Direction | null): void;
  travel(mapId: string, x: number, y: number): void;
  interact(): void;
}
