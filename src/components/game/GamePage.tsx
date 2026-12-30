import { Pixelify_Sans } from "next/font/google";
import Link from "next/link";
import { Game } from "./Game";

const pixel = Pixelify_Sans({ variable: "--font-pixelify", subsets: ["latin"] });

export function GamePage({ view }: { view: "2d" | "3d" }) {
  return (
    <div className={pixel.variable}>
      <Game view={view} />
      <noscript>
        <p className="fixed inset-x-0 bottom-0 z-50 bg-surface p-4 text-center">
          The town needs JavaScript. <Link href="/classic" className="underline">Visit the classic site</Link> instead.
        </p>
      </noscript>
    </div>
  );
}
