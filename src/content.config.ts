import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { projectFields } from "./lib/project-schema";

// Contract: CONTENT_CONTRACT.md (and content/projects/README.md, which the sync owns).
// content/projects/README.md documents the folder and is not a project page.
const projects = defineCollection({
  loader: glob({ pattern: ["*.md", "!README.md"], base: "./content/projects" }),
  schema: projectFields,
});

const webUrl = z.url({ protocol: /^https?$/i, error: "http(s) URL" });
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase slug");

/** Company landing v2 projects shown in the projects menu. See README "Company landing data". */
const companyProjects = defineCollection({
  loader: file("./src/data/projects.json"),
  schema: z.object({
    name: slug,
    category: slug,
    /** Path under public/, e.g. "logos/rtok.svg". null when the project has no logo yet. */
    logo: z.string().regex(/^logos\/[a-z0-9-]+\.svg$/).nullable(),
    /** Optional site URL. When omitted, the site is https://<name>.pyrlyn.dev. */
    url: webUrl.optional(),
  }),
});

const companyDirections = defineCollection({
  loader: file("./src/data/directions.json"),
  schema: z.object({
    id: slug,
    title: z.string().min(1),
    menuTitle: z.string().min(1),
    heroSummary: z.string().min(1),
    description: z.string().min(1),
    icon: z.enum(["ai", "network", "devtools", "languages", "apps", "data"]),
    previewSlugs: z.array(slug),
    /** Display order on the landing (ascending). */
    order: z.number().int().positive(),
  }),
});

const companyPrinciples = defineCollection({
  loader: file("./src/data/principles.json"),
  schema: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    order: z.number().int().positive(),
  }),
});

export const collections = { projects, companyProjects, companyDirections, companyPrinciples };
