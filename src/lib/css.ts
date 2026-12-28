// This site's own rules, minified; the brand's SiteShell inlines them after the theme (SITE_CSS). Order matters:
// parts, products, the hero sweep, then the light theme.
import { minifyCss } from "@pyrlyn/brand/landing/lib/minify.ts";
import landingCss from "../styles/landing.css?raw";
import productsCss from "../styles/products.css?raw";
import motionCss from "../styles/motion.css?raw";
import lightCss from "../styles/light.css?raw";

export const LANDING_CSS = minifyCss([landingCss, productsCss, motionCss, lightCss].join("\n"));
