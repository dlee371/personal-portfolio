import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface SectionProps {
  id: string;
  index: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
}

/**
 * Shared editorial section layout: a numbered label column on wide screens,
 * content column beside it, separated from the previous section by a rule.
 */
export function Section({ id, index, label, title, intro, children }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-20 sm:px-8 md:py-28 lg:grid-cols-[200px_1fr] lg:gap-16">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
          <span className="text-accent">{index}</span>
          <span className="mx-2 text-line-strong">/</span>
          {label}
        </p>
        {/* min-w-0 lets long links truncate instead of widening the page on phones */}
        <div className="min-w-0">
          <Reveal>
            <h2
              id={headingId}
              className="max-w-2xl font-serif text-3xl leading-tight tracking-tight text-ink sm:text-4xl"
            >
              {title}
            </h2>
            {intro ? <div className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal">{intro}</div> : null}
          </Reveal>
          <div className="mt-12">{children}</div>
        </div>
      </div>
    </section>
  );
}
