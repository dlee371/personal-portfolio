"use client";

import { ArrowBigDown, ArrowBigLeft, ArrowBigRight, ArrowBigUp } from "lucide-react";
import type { Direction } from "@/game/types";

interface TouchControlsProps {
  onDirection: (direction: Direction | null) => void;
  onAction: () => void;
}

const pad: { direction: Direction; Icon: typeof ArrowBigUp; cell: string }[] = [
  { direction: "up", Icon: ArrowBigUp, cell: "col-start-2 row-start-1" },
  { direction: "left", Icon: ArrowBigLeft, cell: "col-start-1 row-start-2" },
  { direction: "right", Icon: ArrowBigRight, cell: "col-start-3 row-start-2" },
  { direction: "down", Icon: ArrowBigDown, cell: "col-start-2 row-start-3" },
];

const buttonClass =
  "pixel-frame pointer-events-auto flex touch-none select-none items-center justify-center bg-surface/90 text-ink active:bg-accent active:text-paper";

/** On-screen pad for touch devices. Tapping the map to walk works as well. */
export function TouchControls({ onDirection, onAction }: TouchControlsProps) {
  const release = () => onDirection(null);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden items-end justify-between p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pointer-coarse:flex">
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        {pad.map(({ direction, Icon, cell }) => (
          <button
            key={direction}
            type="button"
            aria-label={`Walk ${direction}`}
            className={`${buttonClass} ${cell} h-12 w-12`}
            onPointerDown={() => onDirection(direction)}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
            onContextMenu={(event) => event.preventDefault()}
          >
            <Icon size={22} aria-hidden="true" />
          </button>
        ))}
      </div>
      <button type="button" aria-label="Use" className={`${buttonClass} mb-8 h-16 w-16 font-pixel text-2xl`} onClick={onAction}>
        A
      </button>
    </div>
  );
}
