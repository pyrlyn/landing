// Structured data for the Pyrlyn company landing (v2): six directions and 50 public open-source products.
// Matches Figma file GQfl2YzqKGdZ19Wavnj6bL ("Landing v2 — company"). Keep copy lowercase.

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

export const DIRECTIONS: DirectionInfo[] = [
  {
    id: "ai-agents",
    number: "01",
    title: "ai & agents",
    menuTitle: "ai & agents",
    heroSummary: "coding agents, local models, voice",
    description: "coding agents, local model runners and inference, voice agents and task tracking for agents.",
    icon: "ai",
    previewSlugs: ["aulo", "cox", "rtok", "runa", "tern"],
    projects: [
      "aulo",
      "cox",
      "inference-keel",
      "issuno",
      "k-sense",
      "octo",
      "octo-computer-use",
      "rtok",
      "runa",
      "tern",
    ].map(makeProject),
  },
  {
    id: "networks",
    number: "02",
    title: "telecommunications & networks",
    menuTitle: "networks & servers",
    heroSummary: "servers, protocols, connected systems",
    description: "networking and server software: web servers, reverse proxies and modern protocols such as http/2, http/3 and quic.",
    icon: "network",
    previewSlugs: ["zhttpd"],
    projects: ["zhttpd"].map(makeProject),
  },
  {
    id: "developer-tools",
    number: "03",
    title: "developer tools",
    menuTitle: "developer tools",
    heroSummary: "cli, build, editors, testing",
    description: "command-line tools, package managers, build caches, ides, editor extensions, testing and benchmarks.",
    icon: "devtools",
    previewSlugs: ["benchcharts", "cargo-slim", "ketch", "cross-kit", "weft"],
    projects: [
      "benchcharts",
      "cargo-slim",
      "control-lima",
      "cross-kit",
      "diffhive",
      "injecta-swift",
      "kerf",
      "ketch",
      "kmp-graal-native",
      "penpotx",
      "pixel-diff",
      "prismax",
      "procwatch",
      "rustx",
      "s3-build-cache",
      "tessera",
      "viewlith",
      "vistudio",
      "weft",
      "zbmk",
    ].map(makeProject),
  },
  {
    id: "languages-runtimes",
    number: "04",
    title: "languages & runtimes",
    menuTitle: "languages & runtimes",
    heroSummary: "compilers, backends, runtimes",
    description: "compilers and compiler backends, jit and aot code generation, runtimes, garbage collection and concurrency.",
    icon: "languages",
    previewSlugs: ["kwa", "spindle", "zdaslang", "zgo", "zrust"],
    projects: [
      "kwa",
      "spindle",
      "stator",
      "zdaslang",
      "zgc",
      "zgo",
      "zjar",
      "zjit",
      "zkotlin",
      "zllvm",
      "zpython",
      "zrust",
    ].map(makeProject),
  },
  {
    id: "desktop-mobile-apps",
    number: "05",
    title: "desktop & mobile apps",
    menuTitle: "desktop & mobile apps",
    heroSummary: "mail, terminals, git, utilities",
    description: "end-user and desktop apps: mail, terminals, git clients, remote desktop and keyboard utilities.",
    icon: "apps",
    previewSlugs: ["bindcalm", "desk-pair", "keel", "mailune", "vesper"],
    projects: ["bindcalm", "desk-pair", "keel", "mailune", "vesper"].map(makeProject),
  },
  {
    id: "data-storage",
    number: "06",
    title: "data & storage",
    menuTitle: "data & storage",
    heroSummary: "embedded databases, extensions",
    description: "embedded databases, sqlite extensions and orm code generation for many languages.",
    icon: "data",
    previewSlugs: ["sqlitex", "zite"],
    projects: ["sqlitex", "zite"].map(makeProject),
  },
];

export const ALL_PROJECTS: ProjectItem[] = DIRECTIONS.flatMap((d) => d.projects);
export const TOTAL_PROJECTS = ALL_PROJECTS.length;

export const OPEN_SOURCE_PRINCIPLES = [
  {
    number: "01",
    title: "open by default",
    body: "source, docs and project websites are public on github and <project>.pyrlyn.dev.",
  },
  {
    number: "02",
    title: "local-first",
    body: "tools run on your machine and keep their data there.",
  },
  {
    number: "03",
    title: "small and native",
    body: "focused tools shipped as native binaries, written in rust, zig, kotlin and swift.",
  },
  {
    number: "04",
    title: "measured",
    body: "benchmarks and checks are part of the work, not an afterthought.",
  },
];
