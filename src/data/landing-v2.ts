// Structured data for the Pyrlyn company landing (v2): six directions and 50 public open-source products.
// Content lives in src/data/landing-v2.json.
// Matches Figma file GQfl2YzqKGdZ19Wavnj6bL ("Landing v2 — company"). Keep copy lowercase.

import content from "./landing-v2.json";

export interface ProjectItem {
  slug: string;
  /** External project website URL. */
  href: string;
  /** Public path to the project SVG mark, or null when the project has no logo yet (viewlith). */
  logoPath: string | null;
}

export interface DirectionInfo {
  id: string;
  number: string;
  title: string;
  menuTitle: string;
  heroSummary: string;
  description: string;
  icon: "ai" | "network" | "devtools" | "languages" | "apps" | "data";
  previewSlugs: string[];
  projects: ProjectItem[];
}

const CUSTOM_URLS: Record<string, string> = {
  mailune: "https://mailune.app",
  rtok: "https://rtok.dev",
};

const NO_LOGO = new Set<string>(["viewlith"]);

function makeProject(slug: string): ProjectItem {
  return {
    slug,
    href: CUSTOM_URLS[slug] ?? `https://${slug}.pyrlyn.dev`,
    logoPath: NO_LOGO.has(slug) ? null : `/logos/${slug}.svg`,
  };
}

const pad = (i: number) => String(i + 1).padStart(2, "0");

export const DIRECTIONS: DirectionInfo[] = content.directions.map((d, i) => ({
  ...d,
  icon: d.icon as DirectionInfo["icon"],
  number: pad(i),
  projects: d.projects.map(makeProject),
}));

export const ALL_PROJECTS: ProjectItem[] = DIRECTIONS.flatMap((d) => d.projects);
export const TOTAL_PROJECTS = ALL_PROJECTS.length;

export const OPEN_SOURCE_PRINCIPLES = content.principles.map((p, i) => ({ ...p, number: pad(i) }));
