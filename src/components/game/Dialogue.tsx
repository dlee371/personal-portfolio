"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { drawPortrait, PORTRAIT_SIZE } from "@/game/portraits";
import type { Portrait } from "@/game/types";

interface DialogueProps {
  speaker?: string;
  portrait?: Portrait;
  pages: string[];
  instant: boolean;
  onClose: () => void;
}

const advanceKeys = new Set(["Space", "Enter", "KeyZ", "KeyE"]);

function PortraitImage({ who }: { who: Portrait }) {
  return (
    <canvas
      ref={(canvas) => {
        const ctx = canvas?.getContext("2d");
        if (ctx) drawPortrait(ctx, who);
      }}
      width={PORTRAIT_SIZE}
      height={PORTRAIT_SIZE}
      aria-hidden="true"
      className="size-24 shrink-0 border-[3px] border-ink sm:size-36"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

/** Speech box along the bottom of the screen. Text types out; press again to skip ahead. */
export function Dialogue({ speaker, portrait, pages, instant, onClose }: DialogueProps) {
  const [page, setPage] = useState(0);
  const [typed, setTyped] = useState(0);
  const text = pages[page];
  const shown = instant ? text.length : typed;
  const done = shown >= text.length;

  const advance = () => {
    if (!done) setTyped(text.length);
    else if (page < pages.length - 1) {
      setPage(page + 1);
      setTyped(0);
    } else onClose();
  };

  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setTyped((n) => n + 1), 18);
    return () => clearTimeout(timer);
  }, [done, typed]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.code === "Escape") onClose();
    else if (advanceKeys.has(event.code) && !event.repeat) {
      event.preventDefault();
      advance();
    }
  });
  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex cursor-pointer items-end justify-center p-3 sm:p-6" onClick={advance}>
      <div
        className={`pixel-frame flex w-full items-start gap-4 bg-surface p-4 text-ink sm:gap-6 sm:p-5 ${
          portrait ? "max-w-3xl" : "max-w-2xl"
        }`}
      >
        {portrait ? <PortraitImage who={portrait} /> : null}
        <div className="min-w-0 flex-1">
          {speaker ? <p className="mb-1 font-pixel text-base text-accent">{speaker}</p> : null}
          {/* Screen readers get the whole line at once instead of letter by letter. */}
          <p className="sr-only" role="status">
            {text}
          </p>
          <p aria-hidden="true" className="min-h-[3.5rem] font-pixel text-lg leading-7 sm:text-xl sm:leading-8">
            {text.slice(0, shown)}
            <span className="opacity-0">{text.slice(shown)}</span>
          </p>
          <button type="button" className="ml-auto block font-pixel text-sm text-muted">
            {done ? (page < pages.length - 1 ? "Next ▸" : "Close ▪") : "Skip ▸"}
          </button>
        </div>
      </div>
    </div>
  );
}
