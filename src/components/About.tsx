import { site } from "@/data/site";
import { Reveal } from "./Reveal";
import { Section } from "./Section";

const interests = [
  "Full-stack development",
  "Artificial intelligence",
  "Backend engineering",
  "Creative software projects",
];

const background = [
  { term: "Education", detail: site.education.school },
  { term: "Field of study", detail: site.education.field },
  { term: "Graduated", detail: site.education.graduated },
  { term: "Focus", detail: "Practical software, AI and emerging technologies" },
];

export function About() {
  return (
    <Section id="about" index="02" label="About" title="A little about me.">
      <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <Reveal>
          <div className="max-w-xl space-y-5 text-[17px] leading-relaxed text-charcoal">
            <p>
              I’m <span className="text-ink">{site.name}</span>, a {site.education.field} graduate from{" "}
              {site.education.school} ({site.education.graduated}). I’m interested in software engineering and AI
              development, and I enjoy building applications that are genuinely useful.
            </p>
            <p>
              I like working across the whole stack — from the interface people use to the services and data behind
              it — and I’m especially curious about how AI can be built into practical, everyday tools.
            </p>
          </div>

          <h3 className="mt-12 font-mono text-xs uppercase tracking-[0.16em] text-muted">Interests</h3>
          <ul className="mt-5 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
            {interests.map((interest) => (
              <li key={interest} className="flex items-center gap-3 bg-surface px-5 py-4 text-[15px] text-ink">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
                {interest}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.1}>
          <aside aria-labelledby="background-heading">
            <h3 id="background-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              Background
            </h3>
            <dl className="mt-5 divide-y divide-line border-y border-line">
              {background.map(({ term, detail }) => (
                <div key={term} className="grid grid-cols-[120px_1fr] gap-4 py-4 text-[15px]">
                  <dt className="text-muted">{term}</dt>
                  <dd className="text-ink">{detail}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </Reveal>
      </div>
    </Section>
  );
}
