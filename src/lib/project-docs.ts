// Verified upstream documentation folders replacing the retired local mirrors.
const UPSTREAM_DOCS = new Set(["aulo", "bindsmith", "cox", "ketch", "rtok", "runa", "stator", "swarfr", "weft"]);

export function projectDocsHref(product: string): string | undefined {
  return UPSTREAM_DOCS.has(product) ? `https://github.com/pyrlyn/${product}/tree/main/docs` : undefined;
}
