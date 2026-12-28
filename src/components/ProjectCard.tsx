import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { statusLabels, type Project } from "@/data/projects";
import { isConfigured } from "@/lib/links";
import { GitHubIcon } from "./icons";

interface ProjectCardProps {
  project: Project;
  index: number;
}

const statusStyles: Record<Project["status"], string> = {
  planned: "border-line-strong text-muted",
  "in-development": "border-accent/30 bg-accent-soft text-accent",
  live: "border-accent bg-accent text-paper",
  completed: "border-ink bg-ink text-paper",
};

export function ProjectCard({ project, index }: ProjectCardProps) {
  const { title, description, technologies, status, image, githubUrl, liveUrl } = project;
  const hasGithub = isConfigured(githubUrl);
  const hasLive = isConfigured(liveUrl);

  return (
    <article className="group flex h-full flex-col rounded-xl border border-line bg-surface p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_12px_32px_-18px_rgba(21,21,21,0.25)] sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-xs text-muted">{String(index + 1).padStart(2, "0")}</span>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider ${statusStyles[status]}`}
        >
          {statusLabels[status]}
        </span>
      </div>

      {image ? (
        <div className="mt-6 overflow-hidden rounded-lg border border-line">
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            className="h-auto w-full object-cover"
            sizes="(min-width: 1024px) 420px, (min-width: 768px) 45vw, 100vw"
          />
        </div>
      ) : null}

      <h3 className="mt-6 font-serif text-2xl leading-snug tracking-tight text-ink">{title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-charcoal">{description}</p>

      {technologies.length > 0 ? (
        <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Technologies used in ${title}`}>
          {technologies.map((tech) => (
            <li key={tech} className="rounded-md bg-ink/[0.04] px-2 py-1 font-mono text-xs text-charcoal">
              {tech}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-auto pt-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5 text-sm">
          {hasGithub ? (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-ink underline-offset-4 hover:underline"
            >
              <GitHubIcon size={15} />
              Source
              <span className="sr-only"> code for {title} (opens in a new tab)</span>
            </a>
          ) : null}
          {hasLive ? (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-ink underline-offset-4 hover:underline"
            >
              Live demo
              <ArrowUpRight size={15} aria-hidden="true" />
              <span className="sr-only"> of {title} (opens in a new tab)</span>
            </a>
          ) : null}
          {!hasGithub && !hasLive ? (
            <p className="text-muted">Repository and demo will be linked here once available.</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
