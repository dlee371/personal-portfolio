import { skillGroups } from "@/data/skills";
import { Reveal } from "./Reveal";
import { Section } from "./Section";

export function Skills() {
  return (
    <Section
      id="skills"
      index="03"
      label="Skills"
      title="Tools I work with."
      intro={
        <>
          The languages, frameworks and tools I use. Items marked{" "}
          <span className="whitespace-nowrap rounded bg-accent-soft px-1.5 py-0.5 font-mono text-xs text-accent">
            learning
          </span>{" "}
          are ones I’m actively studying.
        </>
      }
    >
      <Reveal>
        <dl className="divide-y divide-line border-y border-line">
          {skillGroups.map(({ category, skills }) => (
            <div key={category} className="grid gap-3 py-6 sm:grid-cols-[200px_1fr] sm:gap-8">
              <dt className="text-sm font-medium text-ink">{category}</dt>
              <dd>
                <ul className="flex flex-wrap gap-2">
                  {skills.map(({ name, learning }) => (
                    <li
                      key={name}
                      className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-charcoal"
                    >
                      {name}
                      {learning ? (
                        <span className="rounded bg-accent-soft px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-accent">
                          learning
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </Section>
  );
}
