import type { Metadata } from "next";
import { GamePage } from "@/components/game/GamePage";

export const metadata: Metadata = {
  title: "David Lee — Pixel town (2D)",
};

/** The original 2D town, kept alongside the 3D one on the home page. */
export default function PixelTownPage() {
  return <GamePage view="2d" />;
}
