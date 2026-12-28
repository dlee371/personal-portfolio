import { statusLabels, type Project } from "@/data/projects";
import { site } from "@/data/site";
import { skillGroups } from "@/data/skills";
import type { Destination } from "@/game/types";
import { isConfigured } from "@/lib/links";
import { Terminal, TerminalOption } from "./Terminal";

interface ScreenProps {
  onClose: () => void;
}

const bodyClass = "mt-4 text-[15px] leading-relaxed sm:text-base";
const optionsClass = "mt-6 border-t border-[#8fe0b0]/25 pt-3";

export function ProjectScreen({ project, onClose }: ScreenProps & { project: Project }) {
  const { title, description, technologies, status, githubUrl, liveUrl } = project;
  const hasDemo = isConfigured(liveUrl);
  const hasSource = isConfigured(githubUrl);
  return (
    <Terminal title={title} header="Project machine" onClose={onClose}>
      <p className="mt-1 font-pixel text-[#f0c25a]">{statusLabels[status]}</p>
      <p className={bodyClass}>{description}</p>
      {technologies.length > 0 ? <p className={bodyClass}>Built with {technologies.join(", ")}.</p> : null}
      <div className={optionsClass}>
        {!hasDemo && !hasSource ? (
          <p className="px-2 pb-2 text-sm text-[#dff5e6]/75">
            Still being built. The demo and source code will be available here once they’re ready.
          </p>
        ) : null}
        {hasDemo ? <TerminalOption href={liveUrl}>Open the live demo</TerminalOption> : null}
        {hasSource ? <TerminalOption href={githubUrl}>View the source code</TerminalOption> : null}
      </div>
    </Terminal>
  );
}

export function AboutScreen({ onClose }: ScreenProps) {
  const { education, name } = site;
  return (
    <Terminal title={name} header="David’s computer" onClose={onClose}>
      <p className={bodyClass}>
        {education.field} graduate from {education.school} ({education.graduated}), interested in software engineering,
        AI development and building useful applications.
      </p>
      <p className={bodyClass}>
        Interests: full-stack development, artificial intelligence, backend engineering and creative software projects.
      </p>
      <div className={optionsClass} />
    </Terminal>
  );
}

export function SkillsScreen({ onClose }: ScreenProps) {
  return (
    <Terminal title="Skills" header="Library catalogue" onClose={onClose}>
      <dl className="mt-5 space-y-4">
        {skillGroups.map(({ category, skills }) => (
          <div key={category}>
            <dt className="font-pixel text-[#f0c25a]">{category}</dt>
            <dd className="mt-0.5 text-[15px] leading-relaxed">
              {skills.map((s) => (s.learning ? `${s.name} (learning)` : s.name)).join(", ")}
            </dd>
          </div>
        ))}
      </dl>
      <div className={optionsClass} />
    </Terminal>
  );
}

export function ContactScreen({ onClose }: ScreenProps) {
  const { email, github, linkedin } = site.links;
  return (
    <Terminal title="Get in touch" header="Mail machine" onClose={onClose}>
      <p className={bodyClass}>Whether it’s about a role or a project, I’d be glad to hear from you.</p>
      <div className={optionsClass}>
        {isConfigured(email) ? (
          <TerminalOption href={`mailto:${email}`}>
            Email
            <span className="block font-sans text-sm">{email}</span>
          </TerminalOption>
        ) : null}
        {isConfigured(github) ? <TerminalOption href={github}>GitHub</TerminalOption> : null}
        {isConfigured(linkedin) ? <TerminalOption href={linkedin}>LinkedIn</TerminalOption> : null}
      </div>
    </Terminal>
  );
}

interface TravelScreenProps extends ScreenProps {
  destinations: Destination[];
  onTravel: (destination: Destination) => void;
}

export function TravelScreen({ destinations, onTravel, onClose }: TravelScreenProps) {
  return (
    <Terminal title="Where to?" header="Town map" onClose={onClose}>
      <div className="mt-4">
        {destinations.map((destination) => (
          <TerminalOption key={destination.id} onClick={() => onTravel(destination)}>
            {destination.name}
            <span className="ml-3 text-base opacity-70">{destination.detail}</span>
          </TerminalOption>
        ))}
      </div>
    </Terminal>
  );
}
