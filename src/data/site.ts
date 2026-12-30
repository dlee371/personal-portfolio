/**
 * Site-wide personal details.
 *
 * Leave a value as an empty string ("") until you have the real one.
 * Empty links are never rendered as clickable links: in development they show
 * as a muted "not configured" placeholder, and in production they are hidden.
 */
export const site = {
  name: "David Lee",
  role: "Software Engineer",
  /** Public URL of the deployed site, e.g. "https://davidlee.dev". Used for SEO metadata. */
  url: "https://dlee371.github.io/personal-portfolio/",

  education: {
    school: "Wheaton College",
    field: "Computer Science",
    graduated: "May 2025",
  },

  /**
   * Small status pill shown in the hero. Set `enabled: false` to hide it,
   * or change the label (e.g. "Open to entry-level roles") when that is true.
   */
  status: {
    enabled: true,
    label: "Open to entry-level roles",
  },

  links: {
    email: "davidlee369369@gmail.com",
    github: "https://github.com/dlee371",
    linkedin: "https://www.linkedin.com/in/david-d-lee/",
  },
} as const;

export type SocialKey = keyof typeof site.links;
