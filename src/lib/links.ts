export const isDev = process.env.NODE_ENV === "development";

/** True when a config value has been filled in. */
export function isConfigured(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Sections reachable from the navigation, in page order. */
export const navItems = [
  { id: "top", label: "Home" },
  { id: "projects", label: "Projects" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const;
