"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { site } from "@/data/site";
import { skillGroups } from "@/data/skills";
import { TILE } from "@/game/sprites";
import type { Destination, EngineOptions, GameMap, Interaction, TownEngine, World } from "@/game/types";
import { createWorld } from "@/game/world";
import { Dialogue } from "./Dialogue";
import { AboutScreen, ContactScreen, ProjectScreen, SkillsScreen, TravelScreen } from "./Screens";
import { TouchControls } from "./TouchControls";

type Overlay = Interaction | { kind: "travel" };

const hudButton =
  "pixel-frame bg-surface px-3 py-1 font-pixel text-base text-ink transition-colors hover:bg-accent hover:text-paper sm:text-lg";

type View = "2d" | "3d";

/** Loads only the engine that is needed. 3D falls back to 2D when WebGL is unavailable. */
async function createEngine(view: View, options: EngineOptions): Promise<{ engine: TownEngine; view: View }> {
  if (view === "3d") {
    try {
      const { Engine3D } = await import("@/game/three/engine3d");
      return { engine: new Engine3D(options), view };
    } catch (error) {
      console.warn("3D town unavailable, showing the 2D town instead.", error);
    }
  }
  const { Engine2D } = await import("@/game/engine");
  return { engine: new Engine2D(options), view: "2d" };
}

export function Game({ view: requestedView }: { view: View }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<TownEngine | null>(null);
  const [view, setView] = useState<View>(requestedView);

  const [world] = useState<World>(() => createWorld(projects, skillGroups));
  const [started, setStarted] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [map, setMap] = useState<GameMap>(() => world.maps[world.start.map]);
  const [scale, setScale] = useState(3);
  const [found, setFound] = useState<ReadonlySet<string>>(() => new Set());
  const [celebrated, setCelebrated] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let created: TownEngine | undefined;
    createEngine(requestedView, {
      canvas: canvasRef.current!,
      labelLayer: labelsRef.current!,
      world,
      reducedMotion: reduce,
      onInteract: (interaction) => {
        setReducedMotion(reduce);
        setOverlay(interaction);
        if (interaction.kind === "project") setFound((prev) => new Set(prev).add(interaction.slug));
      },
      onMapChange: setMap,
      onScaleChange: setScale,
    }).then((result) => {
      if (cancelled) return result.engine.destroy();
      created = result.engine;
      setEngine(result.engine);
      setView(result.view);
    });
    return () => {
      cancelled = true;
      created?.destroy();
    };
  }, [world, requestedView]);

  useEffect(() => {
    engine?.setPaused(!started || overlay !== null);
    // Hand the keyboard back to the game once a menu closes.
    if (started && !overlay) canvasRef.current?.focus({ preventScroll: true });
  }, [started, overlay, engine]);

  const close = useCallback(() => {
    if (overlay?.kind === "project" && found.size === projects.length && !celebrated) {
      setCelebrated(true);
      setOverlay({
        kind: "dialogue",
        pages: [
          `You’ve found all ${projects.length} projects. Thanks for exploring!`,
          "If you’d like to talk to David, the Post Office is at the south end of town.",
        ],
      });
    } else setOverlay(null);
  }, [overlay, found, celebrated]);

  const travel = (destination: Destination) => {
    setOverlay(null);
    engine?.travel(destination.map, destination.x, destination.y);
  };

  const project = overlay?.kind === "project" ? projects.find((p) => p.slug === overlay.slug) : undefined;

  return (
    <main id="main" className="fixed inset-0 touch-none select-none overflow-hidden bg-[#141714]">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label="Toy town. Walk with the arrow keys and press Enter to use what is in front of you. The Travel button and the classic site offer the same content without walking."
        className="absolute left-0 top-0 h-full w-full cursor-pointer outline-none [image-rendering:pixelated]"
      />

      {/* Building names, positioned in map space and panned by the engine */}
      <div ref={labelsRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[1]">
        {map.labels.map((label) => (
          <div
            key={`${map.id}-${label.title}`}
            className="absolute -translate-x-1/2 -translate-y-full w-max bg-ink/85 px-2 py-0.5 text-center font-pixel text-sm leading-tight text-paper sm:text-base"
            // The 3D engine positions labels itself.
            style={
              view === "3d"
                ? { left: 0, top: 0, maxWidth: map.id === "town" ? undefined : "8.5rem" }
                : {
                    left: (label.x + 0.5) * TILE * scale,
                    // In town, sit on the roof just above the door sign.
                    top: label.y * TILE * scale + (map.id === "town" ? 35 * scale : 0),
                    maxWidth: (map.id === "town" ? 9 : 3.5) * TILE * scale,
                  }
            }
          >
            {label.title}
            {label.note ? <span className="block text-xs text-[#f3d98b] sm:text-sm">{label.note}</span> : null}
          </div>
        ))}
      </div>

      {started ? (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3 sm:p-4">
            <div className="pixel-frame bg-surface px-3 py-1 font-pixel text-base text-ink sm:text-lg">
              <span role="status">{map.name}</span>
              <span className="block text-sm text-muted">
                Projects {found.size}/{projects.length}
              </span>
            </div>
            <div className="pointer-events-auto flex gap-3">
              <button type="button" className={hudButton} onClick={() => setOverlay({ kind: "travel" })}>
                Travel
              </button>
              <Link href="/classic" className={hudButton}>
                Classic site
              </Link>
            </div>
          </div>
          <TouchControls
            onDirection={(direction) => engine?.setTouchDirection(direction)}
            onAction={() => engine?.interact()}
          />
        </>
      ) : (
        <TitleScreen view={requestedView} ready={engine !== null} onStart={() => setStarted(true)} />
      )}

      {overlay?.kind === "dialogue" ? (
        <Dialogue
          key={overlay.pages[0]}
          speaker={overlay.speaker}
          portrait={overlay.portrait}
          pages={overlay.pages}
          instant={reducedMotion}
          onClose={close}
        />
      ) : null}
      {project ? <ProjectScreen project={project} onClose={close} /> : null}
      {overlay?.kind === "about" ? <AboutScreen onClose={close} /> : null}
      {overlay?.kind === "skills" ? <SkillsScreen onClose={close} /> : null}
      {overlay?.kind === "contact" ? <ContactScreen onClose={close} /> : null}
      {overlay?.kind === "travel" ? (
        <TravelScreen destinations={world.destinations} onTravel={travel} onClose={close} />
      ) : null}
    </main>
  );
}

function TitleScreen({ view, ready, onStart }: { view: View; ready: boolean; onStart: () => void }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-ink/55 p-4">
      <div className="pixel-frame w-full max-w-xl bg-surface px-6 py-8 text-center text-ink sm:px-10 sm:py-10">
        <h1 className="font-pixel text-5xl text-accent sm:text-6xl">{site.name}</h1>
        <p className="mt-3 font-pixel text-xl sm:text-2xl">Building software with curiosity and purpose.</p>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-charcoal">
          This portfolio is a small town. Walk into a building and use the machine inside to open a project.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            type="button"
            autoFocus
            onClick={onStart}
            aria-busy={!ready}
            className="pixel-frame bg-accent px-6 py-2.5 font-pixel text-xl text-paper hover:bg-ink"
          >
            Enter town
          </button>
          <Link href="/classic" className="pixel-frame bg-surface px-6 py-2.5 font-pixel text-xl hover:bg-accent-soft">
            Classic site
          </Link>
        </div>
        <p className="mt-6 text-sm">
          <Link
            href={view === "3d" ? "/pixel" : "/"}
            className="text-accent underline underline-offset-4 hover:text-ink"
          >
            {view === "3d" ? "Play the 2D pixel version" : "Play the 3D version"}
          </Link>
        </p>
        <p className="mt-6 text-sm text-muted pointer-coarse:hidden">
          Arrow keys or WASD to walk, Shift to run, Enter to use. Or just click where you want to go.
        </p>
        <p className="mt-7 hidden text-sm text-muted pointer-coarse:block">
          Use the pad, or tap where you want to go. Tap people and machines to use them.
        </p>
      </div>
    </div>
  );
}
