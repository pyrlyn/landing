// Home: the Free / Pro toggle of the hero.
import { qa, reducedMotion } from "@pyrlyn/brand/landing/scripts/dom.ts";

export function initAudience(): void {
  for (const group of qa("[data-audience-toggle]")) {
    const root = group.closest<HTMLElement>("[data-audience]");
    for (const b of qa("button[data-set-audience]", group)) b.addEventListener("click", () => {
      const apply = () => {
        if (root) root.dataset.audience = b.dataset.setAudience;
        for (const o of qa("button", group)) o.setAttribute("aria-pressed", String(o === b));
      };
      if (document.startViewTransition && !reducedMotion()) document.startViewTransition(apply); else apply();
    });
  }
}
