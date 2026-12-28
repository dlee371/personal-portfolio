import { ArrowDown, ArrowRight } from "lucide-react";
import { site } from "@/data/site";
import { Reveal } from "./Reveal";

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-heading" className="relative">
      <div className="mx-auto max-w-6xl px-6 pb-24 pt-20 sm:px-8 md:pb-32 md:pt-28 lg:pt-36">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
            <span className="block sm:inline">{site.name}</span>
            <span aria-hidden="true" className="mx-2 hidden text-line-strong sm:inline">
              ·
            </span>
            <span className="mt-1 block sm:mt-0 sm:inline">
              {site.education.field}, {site.education.school} ’{site.education.graduated.slice(-2)}
            </span>
          </p>
        </Reveal>

        <Reveal delay={0.08}>
          <h1
            id="hero-heading"
            className="mt-8 max-w-4xl font-serif text-5xl leading-[1.04] tracking-tight text-ink sm:text-6xl lg:text-7xl"
          >
            Building software with <em className="text-accent">curiosity</em> and{" "}
            <em className="text-accent">purpose</em>.
          </h1>
        </Reveal>

        <Reveal delay={0.16}>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-charcoal">
            I’m a Computer Science graduate interested in building practical software applications and exploring
            the possibilities of artificial intelligence.
          </p>
        </Reveal>

        <Reveal delay={0.24}>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <a
              href="#projects"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-paper transition-colors hover:bg-charcoal"
            >
              View Projects
              <ArrowDown size={16} className="transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
            </a>
            <a
              href="#contact"
              className="group inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-6 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Contact Me
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </Reveal>

        {site.status.enabled ? (
          <Reveal delay={0.32}>
            <p className="mt-14 inline-flex items-center gap-2.5 text-sm text-muted">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-accent opacity-50 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              {site.status.label}
            </p>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
