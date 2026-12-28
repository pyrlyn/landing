// Site bundle entry. Every page works without JS; this only enhances the server-rendered markup.
// The brand starts the behaviour every site in this style shares; the rest belongs to this site.
import { idle, q } from "@pyrlyn/brand/landing/scripts/dom.ts";
import { initSite } from "@pyrlyn/brand/landing/scripts/site.ts";
import { initAudience } from "./audience.ts";
import { initRing, initScenes } from "./carousels.ts";
import { initVisuals } from "./visuals.ts";

/** Product-page pricing: the plans widget is a separate chunk, built only when the site has an API_URL. */
function initPlans(): void {
  if (!__PLANS_ENABLED__ || !q("[data-plans][data-api]")) return;
  idle(() => { void import("./plans.ts").then((m) => m.initPlansWidget()); });
}

initSite({ intro: () => { void import("./intro.ts").then((m) => m.playIntro()); } });
initAudience(); initVisuals(); initScenes(); initRing(); initPlans();
