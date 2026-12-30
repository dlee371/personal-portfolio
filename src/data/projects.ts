/**
 * Project data. Edit this file to add, update or reorder projects;
 * the Projects section and ProjectCard component read from it.
 *
 * Optional fields (image, githubUrl, liveUrl) are only rendered when set,
 * so a project never shows a broken image or a dead link.
 */

export type ProjectStatus = "planned" | "in-development" | "live" | "completed";

export const statusLabels: Record<ProjectStatus, string> = {
  planned: "Coming Soon",
  "in-development": "In Development",
  live: "Live",
  completed: "Completed",
};

export interface Project {
  /** Unique, URL-safe identifier. */
  slug: string;
  title: string;
  description: string;
  /** Technologies actually used. Leave empty until the stack is decided. */
  technologies: string[];
  status: ProjectStatus;
  /** Real screenshot only. Put the file in /public/projects/ and reference it as "/projects/name.png". */
  image?: { src: string; alt: string; width: number; height: number };
  githubUrl?: string;
  liveUrl?: string;
}

export const projects: Project[] = [
  {
    slug: "lifequest",
    title: "LifeQuest",
    description:
      "A gamified productivity app that turns real-world goals into a dark-fantasy adventure. Users create a hero, choose an archetype, and grow stronger by completing real tasks, guided by an in-world Dungeon Master.",
    technologies: [],
    status: "live",
    liveUrl: "https://lifequest-hero.netlify.app/",
  },
  {
    slug: "fe-cookies-quality-control",
    title: "Fe Cookies Quality Control",
    description:
      "Quality control tools that check whether every high-iron cookie in a batch has the right amount of iron, and whether lab instruments are reading correctly. Fixed rules flag and explain suspicious results, AI drafts the lab handoff note, and a person makes the final call. Runs on demo data.",
    technologies: [],
    status: "live",
    liveUrl: "https://qc-tools-chi.vercel.app/",
  },
  {
    slug: "lab-robot-puzzle",
    title: "Lab Robot Puzzle",
    description:
      "A browser puzzle game about programming a pipetting robot to fill a 96-well plate in the fewest seconds. Players plan around tip limits and contamination across eight levels, then compare their run with an optimizer’s.",
    technologies: ["C#", ".NET 10", "Blazor WebAssembly", "SVG"],
    status: "live",
    githubUrl: "https://github.com/dlee371/robopuzzle",
    liveUrl: "https://dlee371.github.io/robopuzzle/",
  },
  {
    slug: "ai-job-search-agent",
    title: "AI Job Search Agent",
    description:
      "An AI-powered application designed to help job seekers discover opportunities, analyze job descriptions, and manage applications.",
    technologies: [],
    status: "in-development",
  },
  {
    slug: "personal-knowledge-ai",
    title: "Personal Knowledge AI",
    description:
      "An AI-powered knowledge management application that allows users to upload documents and retrieve information through conversational search.",
    technologies: [],
    status: "in-development",
  },
  {
    slug: "ai-financial-analyst",
    title: "AI Financial Analyst",
    description:
      "An application that analyzes financial data and generates insights using AI-assisted analysis.",
    technologies: [],
    status: "in-development",
  },
  {
    slug: "ai-game-dev-assistant",
    title: "AI Game Development Assistant",
    description:
      "An AI-powered development assistant that helps indie game developers organize ideas, generate content, and troubleshoot code.",
    technologies: [],
    status: "in-development",
  },
];
