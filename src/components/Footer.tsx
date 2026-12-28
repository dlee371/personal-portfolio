import { ArrowUp } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { site } from "@/data/site";
import { SocialIconRow } from "./SocialLinks";

/**
 * With Cache Components enabled, reading the clock during prerender must be
 * cached explicitly. The year is recomputed at most once a day.
 */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="text-sm text-muted">
          © <CopyrightYear /> {site.name}
        </p>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-charcoal underline-offset-4 hover:text-ink hover:underline">
            Play the town
          </Link>
          <SocialIconRow />
          <a
            href="#top"
            className="group inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm text-charcoal transition-colors hover:border-ink hover:text-ink"
          >
            Back to top
            <ArrowUp size={14} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
