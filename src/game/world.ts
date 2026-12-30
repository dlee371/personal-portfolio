import type { Project } from "@/data/projects";
import { site } from "@/data/site";
import type { SkillGroup } from "@/data/skills";
import type { BuildingStyle, Entity, GameMap, Ground, Interaction, MapLabel, Portrait, Warp, World } from "./types";

type ProjectStyle = "guild" | "bakery" | "lab";

/**
 * Projects with a building of their own, keyed by slug. Any project not listed
 * here gets a machine in the Workshop automatically. `x` is the left edge of
 * its plot on the north street.
 */
const ownBuildings: Record<string, { style: ProjectStyle; name: string; x: number }> = {
  lifequest: { style: "guild", name: "Quest Hall", x: 4 },
  "fe-cookies-quality-control": { style: "bakery", name: "Cookie Lab", x: 26 },
  "lab-robot-puzzle": { style: "lab", name: "Robot Lab", x: 36 },
};

const TOWN_W = 47;
const TOWN_H = 28;

const say = (speaker: string | undefined, ...pages: string[]): Interaction => ({
  kind: "dialogue",
  speaker,
  pages,
});

/** Dialogue with a character, whose face shows beside the words. */
const talk = (portrait: Portrait, speaker: string, ...pages: string[]): Interaction => ({
  kind: "dialogue",
  speaker,
  portrait,
  pages,
});

function grid(w: number, h: number, fill: Ground): Ground[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
}

function paint(g: Ground[][], x: number, y: number, w: number, h: number, kind: Ground) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = kind;
}

const prop = (name: string, x: number, y: number, extra: Partial<Entity> = {}): Entity => ({
  id: `${name}-${x}-${y}`,
  x,
  y,
  solid: true,
  sprite: { type: "prop", name },
  ...extra,
});

const machine = (x: number, y: number, project: Project): Entity => ({
  id: `machine-${project.slug}`,
  x,
  y,
  solid: true,
  sprite: { type: "machine", tone: project.liveUrl ? "live" : "building" },
  interaction: { kind: "project", slug: project.slug },
});

/* ---------------------------------------------------------------- Interiors */

interface Room {
  id: string;
  name: string;
  style: BuildingStyle;
  w: number;
  h: number;
  /** Town tile just outside the door. */
  exit: { x: number; y: number };
  entities: Entity[];
  labels?: MapLabel[];
}

/** A rectangular room: two rows of wall on top, floor, and a doorway bottom centre. */
function buildRoom({ id, name, style, w, h, exit, entities, labels = [] }: Room): GameMap {
  const ground = grid(w, h + 1, "floor");
  paint(ground, 0, 0, w, 2, "wall");
  paint(ground, 0, h, w, 1, "void");
  const cx = Math.floor(w / 2);
  ground[h][cx] = "mat";
  return {
    id,
    name,
    style,
    w,
    h: h + 1,
    ground,
    entities,
    labels,
    warps: [{ x: cx, y: h, to: "town", toX: exit.x, toY: exit.y, facing: "down" }],
  };
}

/** Furniture around the machine in each project building. */
const decor: Record<ProjectStyle, Entity[]> = {
  guild: [
    prop("banner", 2, 1),
    prop("banner", 8, 1),
    prop("torch", 4, 1),
    prop("torch", 6, 1),
    prop("armor", 1, 2, {
      interaction: say(
        undefined,
        "A polished suit of armor. A small plaque reads: “Finished a real task today.”"
      ),
    }),
    prop("armor", 9, 2),
    prop("table", 2, 5, {
      interaction: say(
        undefined,
        "A quest board, laid flat: “Choose an archetype. Do the deed. Grow stronger.”"
      ),
    }),
    prop("crate", 9, 6),
  ],
  bakery: [
    prop("window", 2, 1),
    prop("window", 8, 1),
    prop("oven", 1, 2, {
      interaction: say(
        undefined,
        "Warm. A batch is due out soon. Every cookie gets checked, not just the average."
      ),
    }),
    prop("oven", 2, 2),
    prop("counter", 8, 2),
    prop("counter", 9, 2),
    prop("cookies", 2, 5, {
      interaction: say(
        undefined,
        "A tray of cookies, each tagged with its iron content. They smell excellent."
      ),
    }),
    prop("plant", 9, 6),
  ],
  lab: [
    prop("window", 2, 1),
    prop("window", 8, 1),
    prop("reagents", 1, 2, {
      interaction: say(undefined, "Four reagents: blue, orange, purple and green. One clean tip for each, please."),
    }),
    prop("counter", 2, 2),
    prop("counter", 8, 2),
    prop("robotarm", 9, 2, {
      interaction: say(
        undefined,
        "A pipetting robot, practising. Pick up a tip, aspirate, dispense, eject the tip. Every move costs time."
      ),
    }),
    prop("wellplate", 2, 5, {
      interaction: say(undefined, "A 96-well plate: eight rows, twelve columns, and a few wells already filled."),
    }),
    prop("plant", 9, 6),
  ],
};

/* -------------------------------------------------------------------- World */

interface Plot {
  id: string;
  style: BuildingStyle;
  name: string;
  note: string;
  detail: string;
  x: number;
  y: number;
  w: number;
}

const BUILDING_H = 5;

export function createWorld(projects: Project[], skillGroups: SkillGroup[]): World {
  const { education, name } = site;
  const featured = projects.filter((p) => p.slug in ownBuildings);
  const workshop = projects.filter((p) => !(p.slug in ownBuildings));

  const plots: Plot[] = [
    ...featured.map((project): Plot => {
      const { style, name: buildingName, x } = ownBuildings[project.slug];
      return {
        id: project.slug,
        style,
        name: buildingName,
        note: project.title,
        detail: `Project: ${project.title}`,
        x,
        y: 4,
        w: 7,
      };
    }),
    {
      id: "workshop",
      style: "workshop",
      name: "Workshop",
      note: "Projects in progress",
      detail: `${workshop.length} projects in progress`,
      x: 14,
      y: 4,
      w: 9,
    },
    { id: "home", style: "home", name: "David’s House", note: "About me", detail: "About me", x: 4, y: 17, w: 7 },
    {
      id: "library",
      style: "library",
      name: "Library",
      note: "Skills",
      detail: "Skills and tools",
      x: 14,
      y: 17,
      w: 9,
    },
    {
      id: "post",
      style: "post",
      name: "Post Office",
      note: "Contact",
      detail: "Email, GitHub, LinkedIn",
      x: 26,
      y: 17,
      w: 7,
    },
  ];

  const doorOf = (id: string) => {
    const plot = plots.find((p) => p.id === id)!;
    return { x: plot.x + Math.floor(plot.w / 2), y: plot.y + BUILDING_H - 1 };
  };
  const exitOf = (id: string) => {
    const door = doorOf(id);
    return { x: door.x, y: door.y + 1 };
  };

  const rooms: GameMap[] = [];

  /* One room per featured project */
  for (const project of featured) {
    const { style, name: roomName } = ownBuildings[project.slug];
    rooms.push(
      buildRoom({
        id: project.slug,
        name: roomName,
        style,
        w: 11,
        h: 7,
        exit: exitOf(project.slug),
        entities: [prop("rug", 4, 3, { w: 3, h: 2, solid: false }), machine(5, 3, project), ...decor[style]],
      })
    );
  }

  /* Workshop: grows downward by a row for every four projects */
  const columns = [2, 6, 10, 14];
  const rows = Math.max(1, Math.ceil(workshop.length / columns.length));
  rooms.push(
    buildRoom({
      id: "workshop",
      name: "Workshop",
      style: "workshop",
      w: 17,
      h: 5 + rows * 3,
      exit: exitOf("workshop"),
      labels: workshop.map((project, i) => ({
        x: columns[i % 4],
        y: 2.3 + Math.floor(i / 4) * 3,
        title: project.title,
      })),
      entities: [
        ...workshop.map((project, i) => machine(columns[i % 4], 3 + Math.floor(i / 4) * 3, project)),
        prop("pipes", 4, 1),
        prop("pipes", 12, 1),
        prop("blueprint", 8, 1),
        prop("crate", 0, 4 + rows * 3),
        prop("crate", 1, 4 + rows * 3),
        prop("barrel", 16, 4 + rows * 3),
        prop("toolbench", 12, 4 + rows * 3, {
          interaction: say(undefined, "Tools, half a circuit board and a cold cup of coffee. Work in progress."),
        }),
      ],
    })
  );

  rooms.push(
    buildRoom({
      id: "home",
      name: "David’s House",
      style: "home",
      w: 11,
      h: 7,
      exit: exitOf("home"),
      entities: [
        prop("rug", 4, 4, { w: 3, h: 2, solid: false }),
        prop("window", 3, 1),
        prop("diploma", 5, 1),
        prop("window", 7, 1),
        prop("bed", 9, 2, { h: 2 }),
        prop("bookshelf", 0, 2),
        prop("plant", 0, 6),
        prop("desk", 2, 2, { interaction: { kind: "about" } }),
        {
          id: "david",
          x: 5,
          y: 3,
          solid: true,
          facing: "down",
          sprite: { type: "character", look: "david" },
          interaction: talk(
            "david",
            "David",
            `Hi, I’m ${name.split(" ")[0]}. Thanks for stopping by!`,
            `I studied ${education.field} at ${education.school} and graduated in ${education.graduated}.`,
            "I’m interested in full-stack development, AI, backend engineering and creative software projects. Like this town.",
            "The computer on my desk has the short version. If you’d like to talk, the Post Office has my details."
          ),
        },
      ],
    })
  );

  /* Library: one shelf per skill category, plus the full catalogue */
  const shelfX = [1, 4, 10, 13, 1, 13, 4, 10];
  rooms.push(
    buildRoom({
      id: "library",
      name: "Library",
      style: "library",
      w: 15,
      h: 8,
      exit: exitOf("library"),
      labels: skillGroups.slice(0, shelfX.length).map((group, i) => ({
        x: shelfX[i],
        y: i < 4 ? 1 : 4,
        title: group.category,
      })),
      entities: [
        prop("rug", 6, 3, { w: 3, h: 2, solid: false }),
        ...skillGroups.slice(0, shelfX.length).map((group, i) =>
          prop("bookshelf", shelfX[i], i < 4 ? 2 : 5, {
            interaction: say(
              `${group.category} shelf`,
              group.skills.map((s) => (s.learning ? `${s.name} (learning)` : s.name)).join(", ") + "."
            ),
          })
        ),
        {
          id: "catalogue",
          x: 7,
          y: 3,
          solid: true,
          sprite: { type: "machine", tone: "info" },
          interaction: { kind: "skills" },
        },
        prop("plant", 0, 7),
        prop("plant", 14, 7),
      ],
    })
  );

  rooms.push(
    buildRoom({
      id: "post",
      name: "Post Office",
      style: "post",
      w: 11,
      h: 7,
      exit: exitOf("post"),
      entities: [
        prop("rug", 4, 3, { w: 3, h: 2, solid: false }),
        prop("pigeonholes", 2, 1),
        prop("pigeonholes", 8, 1),
        prop("counter", 3, 3),
        prop("counter", 4, 3),
        prop("counter", 6, 3),
        prop("counter", 7, 3),
        {
          id: "mail-machine",
          x: 5,
          y: 3,
          solid: true,
          sprite: { type: "machine", tone: "info" },
          interaction: { kind: "contact" },
        },
        prop("crate", 0, 6),
        prop("plant", 10, 6),
      ],
    })
  );

  const town = buildTown(plots, doorOf, rooms, projects.length);

  return {
    maps: Object.fromEntries([town, ...rooms].map((m) => [m.id, m])),
    start: { map: "town", x: 18, y: 9, facing: "down" },
    destinations: plots.map((plot) => {
      const room = rooms.find((r) => r.id === plot.id)!;
      return {
        id: plot.id,
        name: plot.name,
        detail: plot.detail,
        map: plot.id,
        x: Math.floor(room.w / 2),
        y: room.h - 2,
      };
    }),
  };
}

function buildTown(
  plots: Plot[],
  doorOf: (id: string) => { x: number; y: number },
  rooms: GameMap[],
  projectCount: number
): GameMap {
  const ground = grid(TOWN_W, TOWN_H, "grass");
  const entities: Entity[] = [];
  const warps: Warp[] = [];

  // Streets, plaza, pond
  paint(ground, 4, 9, 39, 2, "path");
  paint(ground, 4, 22, 39, 2, "path");
  paint(ground, 12, 9, 1, 15, "path");
  paint(ground, 24, 9, 1, 15, "path");
  paint(ground, 34, 9, 1, 15, "path");
  paint(ground, 12, 13, 13, 1, "path");
  paint(ground, 14, 9, 9, 6, "plaza");
  paint(ground, 27, 12, 5, 3, "water");
  paint(ground, 5, 12, 5, 3, "flowers");
  // Garden south of the Robot Lab, with a walk down the middle
  paint(ground, 37, 13, 5, 7, "flowers");
  paint(ground, 39, 11, 1, 11, "path");

  for (const plot of plots) {
    const door = doorOf(plot.id);
    const room = rooms.find((r) => r.id === plot.id)!;
    ground[door.y + 1][door.x] = "path";
    entities.push({
      id: `building-${plot.id}`,
      x: plot.x,
      y: plot.y,
      w: plot.w,
      h: BUILDING_H,
      solid: true,
      sprite: { type: "building", style: plot.style, w: plot.w, h: BUILDING_H },
    });
    warps.push({
      x: door.x,
      y: door.y,
      to: plot.id,
      toX: Math.floor(room.w / 2),
      toY: room.h - 2,
      facing: "up",
    });
  }

  // Forest edge
  const tree = (x: number, y: number) => entities.push(prop((x * 7 + y * 13) % 5 === 0 ? "pine" : "tree", x, y));
  for (let x = 0; x < TOWN_W; x++) {
    for (const y of [0, 1, TOWN_H - 2, TOWN_H - 1]) tree(x, y);
  }
  for (let y = 2; y < TOWN_H - 2; y++) {
    for (const x of [0, 1, TOWN_W - 2, TOWN_W - 1]) tree(x, y);
  }
  for (const [x, y] of [
    [2, 3],
    [12, 3],
    [12, 6],
    [24, 3],
    [24, 5],
    [34, 3],
    [2, 7],
    [34, 7],
    [2, 12],
    [2, 15],
    [3, 25],
    [44, 3],
    [44, 7],
    [44, 12],
    [44, 16],
    [44, 20],
    [44, 25],
    [36, 12],
    [42, 12],
    [36, 17],
    [42, 17],
    [34, 25],
    [12, 25],
    [24, 25],
    [2, 20],
  ]) {
    tree(x, y);
  }

  for (const [x, y] of [
    [14, 11],
    [22, 11],
    [11, 21],
    [25, 21],
    [11, 8],
    [25, 8],
    [35, 8],
    [35, 21],
  ])
    entities.push(prop("lamp", x, y));
  for (const [x, y] of [
    [15, 14],
    [21, 14],
    [37, 20],
    [41, 20],
  ])
    entities.push(prop("bench", x, y));
  for (const [x, y] of [
    [5, 24],
    [9, 24],
    [15, 24],
    [21, 24],
    [27, 24],
    [31, 24],
    [37, 24],
    [41, 24],
  ])
    entities.push(prop("bush", x, y));

  entities.push(
    prop("fountain", 17, 11, {
      w: 3,
      h: 2,
      interaction: say(undefined, "The water is cold and very clear. Someone has dropped a semicolon in it."),
    }),
    prop("sign", 16, 10, {
      interaction: say(
        "Signpost",
        "North: Quest Hall, Workshop, Cookie Lab, Robot Lab. South: David’s House, Library, Post Office."
      ),
    }),
    {
      id: "guide",
      x: 20,
      y: 10,
      solid: true,
      facing: "left",
      sprite: { type: "character", look: "guide" },
      interaction: talk(
        "guide",
        "Town guide",
        `Welcome! ${projectCount} of David’s projects live in this town.`,
        "Walk into a building, step up to the machine inside, and use it to open the project.",
        "In a hurry? “Travel” at the top takes you straight to any building."
      ),
    },
    {
      id: "knight",
      x: 9,
      y: 11,
      solid: true,
      facing: "up",
      sprite: { type: "character", look: "knight" },
      interaction: talk(
        "knight",
        "Off-duty knight",
        "The Quest Hall? That’s LifeQuest. You finish a real task, and your hero grows stronger.",
        "I did my laundry this morning. Glorious."
      ),
    },
    {
      id: "baker",
      x: 27,
      y: 11,
      solid: true,
      facing: "down",
      sprite: { type: "character", look: "baker" },
      interaction: talk(
        "baker",
        "Baker",
        "A batch can have a perfect average while single cookies are way off.",
        "The machine in the Cookie Lab catches that."
      ),
    },
    {
      id: "cat",
      x: 15,
      y: 12,
      solid: true,
      sprite: { type: "cat" },
      wander: 2,
      interaction: talk("cat", "Cat", "Mrrp."),
    }
  );

  return {
    id: "town",
    name: "Town Square",
    style: "town",
    w: TOWN_W,
    h: TOWN_H,
    ground,
    entities,
    warps,
    labels: plots.map((plot) => ({
      x: plot.x + Math.floor(plot.w / 2),
      y: plot.y,
      title: plot.name,
      note: plot.note,
    })),
  };
}
