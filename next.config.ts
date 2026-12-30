import type { NextConfig } from "next";

/** Set by the GitHub Pages workflow, which hosts plain files under /personal-portfolio. */
const staticExport: NextConfig =
  process.env.STATIC_EXPORT === "true"
    ? { output: "export", trailingSlash: true, basePath: process.env.PAGES_BASE_PATH || undefined }
    : {};

const nextConfig: NextConfig = {
  ...staticExport,
  turbopack: {
    // Pin the project root so a stray lockfile in a parent folder is not picked up.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
