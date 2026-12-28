import { Mail } from "lucide-react";
import type { ComponentType } from "react";
import { site, type SocialKey } from "@/data/site";
import { isConfigured, isDev } from "@/lib/links";
import { GitHubIcon, LinkedInIcon } from "./icons";

const socials: Record<SocialKey, { label: string; Icon: ComponentType<{ size?: number }> }> = {
  github: { label: "GitHub", Icon: GitHubIcon },
  linkedin: { label: "LinkedIn", Icon: LinkedInIcon },
  email: { label: "Email", Icon: Mail },
};

function hrefFor(key: SocialKey, value: string) {
  return key === "email" ? `mailto:${value}` : value;
}

interface SocialIconLinkProps {
  network: SocialKey;
  className?: string;
}

/**
 * Icon-only link to a profile. When the URL is not configured it renders a
 * muted, non-interactive placeholder in development and nothing in production.
 */
export function SocialIconLink({ network, className = "" }: SocialIconLinkProps) {
  const { label, Icon } = socials[network];
  const value = site.links[network];
  const base = `inline-flex h-9 w-9 items-center justify-center rounded-full ${className}`;

  if (!isConfigured(value)) {
    if (!isDev) return null;
    return (
      <span
        className={`${base} cursor-not-allowed border border-dashed border-line-strong text-line-strong`}
        title={`${label} not configured — set links.${network} in src/data/site.ts`}
      >
        <Icon size={16} />
        <span className="sr-only">{label} (not configured)</span>
      </span>
    );
  }

  const external = network !== "email";
  return (
    <a
      href={hrefFor(network, value)}
      className={`${base} text-charcoal transition-colors hover:bg-ink/5 hover:text-ink`}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <Icon size={16} />
    </a>
  );
}

export function SocialIconRow({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <SocialIconLink network="github" />
      <SocialIconLink network="linkedin" />
    </div>
  );
}
