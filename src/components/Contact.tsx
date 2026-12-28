import { ArrowUpRight, Mail } from "lucide-react";
import type { ComponentType } from "react";
import { site, type SocialKey } from "@/data/site";
import { isConfigured, isDev } from "@/lib/links";
import { GitHubIcon, LinkedInIcon } from "./icons";
import { Reveal } from "./Reveal";
import { Section } from "./Section";

const channels: { key: SocialKey; label: string; Icon: ComponentType<{ size?: number }> }[] = [
  { key: "email", label: "Email", Icon: Mail },
  { key: "github", label: "GitHub", Icon: GitHubIcon },
  { key: "linkedin", label: "LinkedIn", Icon: LinkedInIcon },
];

/** Readable form of a link value, e.g. "github.com/username". */
function display(key: SocialKey, value: string) {
  if (key === "email") return value;
  return value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export function Contact() {
  const configured = channels.filter(({ key }) => isConfigured(site.links[key]));
  const visible = isDev ? channels : configured;

  return (
    <Section
      id="contact"
      index="04"
      label="Contact"
      title="Let’s talk."
      intro="Whether it’s about a role, a project, or something you’re building with AI, I’d be glad to hear from you."
    >
      <Reveal>
        {visible.length > 0 ? (
          <ul className="divide-y divide-line border-y border-line">
            {visible.map(({ key, label, Icon }) => {
              const value = site.links[key];
              const rowClass = "flex items-center gap-5 py-6";

              if (!isConfigured(value)) {
                // Development-only placeholder: never rendered in production builds.
                return (
                  <li key={key} className={`${rowClass} text-muted`}>
                    <Icon size={18} />
                    <span className="w-24 text-sm">{label}</span>
                    <span className="rounded border border-dashed border-line-strong px-2 py-1 font-mono text-xs">
                      Not configured — set links.{key} in src/data/site.ts
                    </span>
                  </li>
                );
              }

              const href = key === "email" ? `mailto:${value}` : value;
              const external = key !== "email";
              return (
                <li key={key}>
                  <a
                    href={href}
                    className={`group ${rowClass} text-ink`}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <span className="text-muted transition-colors group-hover:text-accent">
                      <Icon size={18} />
                    </span>
                    <span className="w-24 text-sm text-muted max-sm:sr-only">{label}</span>
                    <span className="min-w-0 flex-1 truncate font-serif text-lg sm:text-2xl">
                      {display(key, value)}
                    </span>
                    <ArrowUpRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                    />
                    {external ? <span className="sr-only">(opens in a new tab)</span> : null}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted">Contact details will be added soon.</p>
        )}
      </Reveal>
    </Section>
  );
}
