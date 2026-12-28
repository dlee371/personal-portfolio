/**
 * Skills, grouped by category. Mark anything you are still studying with
 * `learning: true`; it is shown with a "learning" tag rather than implied as
 * an established skill.
 */

export interface Skill {
  name: string;
  learning?: boolean;
}

export interface SkillGroup {
  category: string;
  skills: Skill[];
}

export const skillGroups: SkillGroup[] = [
  {
    category: "Languages",
    skills: [{ name: "Python" }, { name: "JavaScript" }, { name: "TypeScript" }, { name: "SQL" }],
  },
  {
    category: "Frontend",
    skills: [
      { name: "React" },
      { name: "Next.js" },
      { name: "HTML" },
      { name: "CSS" },
      { name: "Tailwind CSS" },
    ],
  },
  {
    category: "Backend",
    skills: [{ name: "Python" }, { name: "FastAPI" }, { name: "REST APIs" }, { name: "PostgreSQL" }],
  },
  {
    category: "AI Development",
    skills: [
      { name: "LLM integration" },
      { name: "Prompt engineering" },
      { name: "AI-assisted development" },
      { name: "RAG and AI agents", learning: true },
    ],
  },
  {
    category: "Tools",
    skills: [
      { name: "Git" },
      { name: "GitHub" },
      { name: "Claude Code" },
      { name: "Docker", learning: true },
    ],
  },
];
