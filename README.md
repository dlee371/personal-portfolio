# David Lee — Portfolio

A developer portfolio you can walk around in. The home page is a small 3D toy village, drawn at low resolution like an early-2000s console game: each building holds a machine that opens a project, or tells you about David, his skills or how to get in touch.

- `/` — the 3D town (falls back to 2D if the browser has no WebGL)
- `/pixel` — the same town as a 2D pixel-art game
- `/classic` — the same content as a conventional scrolling page, for visitors in a hurry

All versions read from the same files in `src/data/`, so an update shows up everywhere.

## Controls

| Action | Keyboard | Mouse / touch |
| ------ | -------- | ------------- |
| Walk   | Arrow keys or WASD (Shift to run) | Click or tap a spot, or use the on-screen pad |
| Use a machine, talk, read | Enter, Space, Z or E | Click or tap it, or press A |
| Close a screen | Escape | "Step away" |
| Jump to a building | — | **Travel** button |

## Technology stack

| Area       | Choice                                        |
| ---------- | --------------------------------------------- |
| Framework  | Next.js 16 (App Router)     |
| Language   | TypeScript                                    |
| Styling    | Tailwind CSS 4                                |
| Icons      | Lucide (plus inline GitHub / LinkedIn marks)  |
| Game       | three.js (3D town), Canvas 2D (pixel town)    |
| Animation  | Framer Motion on the classic site (respects reduced motion) |
| Fonts      | Newsreader (headings), Geist and Geist Mono via `next/font` |
| Hosting    | GitHub Pages, as a static export   |

## Project structure

```
src/
  app/
    layout.tsx      Root layout, fonts, SEO metadata, skip link
    page.tsx        The 3D town
    pixel/page.tsx  The 2D town
    classic/page.tsx  The classic scrolling site
    globals.css     Design tokens (colors, fonts) and base styles
    icon.svg        Favicon
  game/             Game code with no React in it
    world.ts        Town layout, rooms, characters and their lines
    engine.ts       2D engine: movement, camera, input, rendering
    three/          3D engine, models (built in code) and scene assembly
    grid.ts         Collision and click-to-walk pathfinding
    portraits.ts    Close-up faces shown in the dialogue box
    sprites.ts      2D artwork, drawn in code; ground tiles are reused in 3D
    types.ts
  components/
    game/           Game page, dialogue box, machine screens, touch pad
    Navbar.tsx      Sticky nav, active-section highlight, mobile menu
    Hero.tsx
    Projects.tsx    Renders the project list
    ProjectCard.tsx Reusable card for one project
    About.tsx       About text, interests and background
    Skills.tsx
    Contact.tsx
    Footer.tsx      Copyright year (set at build time), back-to-top link
    Section.tsx     Shared numbered section layout
    Reveal.tsx      Scroll-in animation wrapper
    SocialLinks.tsx GitHub / LinkedIn icon links
    icons.tsx       Brand SVG icons
  data/
    site.ts         Name, education, status pill, contact links
    projects.ts     Project list
    skills.ts       Skills grouped by category
  lib/
    links.ts        Nav items and link helpers
```

## Updating content

All personal content lives in `src/data/`. You should not need to touch components to update the site.

- **Contact links** — fill in `links.email`, `links.github` and `links.linkedin` in `src/data/site.ts`. Empty values are never rendered as clickable links: in development they appear as a dashed "not configured" placeholder so you can see where they go; in a production build they are hidden.
- **Status pill** — edit `status` in `src/data/site.ts`, or set `enabled: false` to hide it.
- **Projects** — edit `src/data/projects.ts`. Each project supports `title`, `description`, `technologies`, `status` (`planned` → "Coming Soon", `in-development`, `live`, `completed`), and the optional `image`, `githubUrl` and `liveUrl`. Optional fields only appear when set. For an image, put a real screenshot in `public/projects/` and reference it as `/projects/file.png` with its width and height.
- **Projects in the town** — new projects get a machine in the Workshop automatically. To give one its own building, add it to `ownBuildings` in `src/game/world.ts`; that also needs a building style (room colours and exterior in `sprites.ts`, exterior in `three/models.ts`), furniture in `decor`, and a free plot in the town.
- **Characters and signs** — what people say is in `src/game/world.ts`.
- **Skills** — edit `src/data/skills.ts`. Mark anything you are still learning with `learning: true`.
- **Site URL** — set `url` in `src/data/site.ts` so social-sharing metadata uses absolute URLs.

## Installation

Requires Node.js 20.9 or newer (developed with Node 24 and npm 11).

```bash
npm install
```

## Development

```bash
npm run dev
```

Then open http://localhost:3000.

Checks:

```bash
npx tsc --noEmit
```

```bash
npm run lint
```

## Build

```bash
npm run build
```

```bash
npm start
```

`npm start` serves the production build on http://localhost:3000.

## Deployment (GitHub Pages)

Every push to `portfolio-town` runs `.github/workflows/deploy.yml`, which lints, builds and publishes the site to https://dlee371.github.io/personal-portfolio/.

GitHub Pages hosts plain files under a sub-path, so the workflow sets two variables that `next.config.ts` reads: `STATIC_EXPORT=true` (write static files to `out/`) and `PAGES_BASE_PATH` (the sub-path). Without them, `npm run build` and `npm start` work as usual. Features that need a server (API routes, server actions, Cache Components) won't work in the exported site.

The site also runs on Vercel without any extra settings. If its address changes, update `url` in `src/data/site.ts`.
