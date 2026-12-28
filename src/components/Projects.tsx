import { projects } from "@/data/projects";
import { ProjectCard } from "./ProjectCard";
import { Reveal } from "./Reveal";
import { Section } from "./Section";

export function Projects() {
  return (
    <Section
      id="projects"
      index="01"
      label="Projects"
      title="Selected work, in progress."
      intro="Applications I’m building, from live apps for productivity and quality control to a set of AI-focused tools. Each one links to its source code and a live demo as they become available."
    >
      <ul className="grid gap-5 md:grid-cols-2">
        {projects.map((project, i) => (
          <li key={project.slug}>
            <Reveal delay={(i % 2) * 0.08} className="h-full">
              <ProjectCard project={project} index={i} />
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}
