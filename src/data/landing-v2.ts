// Structured data for the Pyrlyn company landing (v2): six directions and the public projects.
// Source files: src/data/projects.json, src/data/directions.json, src/data/principles.json, src/data/nav.json.
// Loaded through Astro content collections (see src/content.config.ts), which validate them with zod.
import { getCollection } from "astro:content";
import nav from "./nav.json";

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

export interface NavLink {
  label: string;
  href: string;
  internal?: boolean;
}

const pad = (i: number) => String(i + 1).padStart(2, "0");

function projectHref(name: string, override?: string): string {
  return override ?? `https://${name}.pyrlyn.dev`;
}

async function loadDirections(): Promise<DirectionInfo[]> {
  const [directionEntries, projectEntries] = await Promise.all([
    getCollection("companyDirections"),
    getCollection("companyProjects"),
  ]);
  const directionIds = new Set(directionEntries.map((d) => d.data.id));
  for (const p of projectEntries) {
    if (!directionIds.has(p.data.category)) {
      throw new Error(`projects.json: "${p.data.name}" has unknown category "${p.data.category}"`);
    }
  }
  const ordered = [...directionEntries].sort((a, b) => a.data.order - b.data.order);
  return ordered.map((entry, i) => {
    const d = entry.data;
    const projects = projectEntries
      .filter((p) => p.data.category === d.id)
      .map((p) => ({
        slug: p.data.name,
        href: projectHref(p.data.name, p.data.url),
        logoPath: p.data.logo ? `/${p.data.logo}` : null,
      }));
    for (const preview of d.previewSlugs) {
      if (!projects.some((p) => p.slug === preview)) {
        throw new Error(`directions.json: preview "${preview}" is not a project in "${d.id}"`);
      }
    }
    return { ...d, number: pad(i), projects };
  });
}

export const DIRECTIONS: DirectionInfo[] = await loadDirections();
export const ALL_PROJECTS: ProjectItem[] = DIRECTIONS.flatMap((d) => d.projects);
export const TOTAL_PROJECTS = ALL_PROJECTS.length;

const principleEntries = await getCollection("companyPrinciples");
export const OPEN_SOURCE_PRINCIPLES = [...principleEntries]
  .sort((a, b) => a.data.order - b.data.order)
  .map((p, i) => ({ title: p.data.title, body: p.data.body, number: pad(i) }));

export const NAV = nav as {
  header: NavLink[];
  mobile: NavLink[];
  github: { href: string; label: string; menuLabel: string };
  desktopMenuOrder: string[];
  mobileMenuOrder: string[];
  footerCompany: NavLink[];
};

export function directionsInOrder(order: string[]): DirectionInfo[] {
  return order.map((id) => {
    const d = DIRECTIONS.find((x) => x.id === id);
    if (!d) throw new Error(`nav.json: unknown direction "${id}"`);
    return d;
  });
}
