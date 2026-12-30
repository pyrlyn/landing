export {};
import { isValidEmail } from "../lib/email.ts";
import { acceptedNewsletterReceipt, newsletterError, newsletterPayload } from "../lib/newsletter.ts";
// Client-side interactivity for Pyrlyn company landing v2:
// 1. Accessible projects mega-menu + mobile drawer (aria-expanded, Esc, scrim click, focus return)
// 2. Newsletter form with Cloudflare Turnstile explicit widget, client validation, double-submit guard,
//    neutral receipt, and server/network error handling.

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: "light" | "dark" | "auto";
      size?: "normal" | "compact" | "flexible";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: (errorCode?: string) => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}


function initNavigation(): void {
  const trigger = document.querySelector<HTMLButtonElement>("[data-projects-trigger]");
  const menu = document.querySelector<HTMLElement>("[data-projects-megamenu]");
  const scrim = document.querySelector<HTMLElement>("[data-megamenu-scrim]");
  const mobileToggle = document.querySelector<HTMLButtonElement>("[data-mobile-menu-toggle]");
  const mobileDrawer = document.querySelector<HTMLElement>("[data-mobile-drawer]");

  const isMobileViewport = () => window.matchMedia("(max-width: 960px)").matches;

  let lastTrigger: HTMLElement | null = null;

  function openMegaMenu(source?: HTMLElement | null): void {
    if (!menu || !trigger || !scrim) return;
    lastTrigger = source ?? trigger;
    menu.hidden = false;
    scrim.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const firstLink = menu.querySelector<HTMLElement>("a, button");
    firstLink?.focus();
  }

  function closeMegaMenu(restoreFocus = false): void {
    if (!menu || !trigger || !scrim || menu.hidden) return;
    menu.hidden = true;
    scrim.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restoreFocus && lastTrigger) {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function openMobileDrawer(): void {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.hidden = false;
    mobileToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    const first = mobileDrawer.querySelector<HTMLElement>("a, button");
    first?.focus();
  }

  function closeMobileDrawer(restoreFocus = false): void {
    if (!mobileDrawer || !mobileToggle || mobileDrawer.hidden) return;
    mobileDrawer.hidden = true;
    mobileToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (restoreFocus) mobileToggle.focus();
  }

  trigger?.addEventListener("click", () => {
    if (menu?.hidden) openMegaMenu(trigger);
    else closeMegaMenu(true);
  });

  scrim?.addEventListener("click", () => closeMegaMenu(false));

  mobileToggle?.addEventListener("click", () => {
    if (mobileDrawer?.hidden) openMobileDrawer();
    else closeMobileDrawer(true);
  });

  document.querySelectorAll<HTMLElement>("[data-open-projects]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isMobileViewport()) {
        openMobileDrawer();
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
        openMegaMenu(btn);
      }
    });
  });

  document.querySelectorAll<HTMLElement>("[data-close-megamenu]").forEach((el) => {
    el.addEventListener("click", () => closeMegaMenu(false));
  });

  document.querySelectorAll<HTMLElement>("[data-close-mobile]").forEach((el) => {
    el.addEventListener("click", () => closeMobileDrawer(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (menu && !menu.hidden) {
      e.preventDefault();
      closeMegaMenu(true);
    } else if (mobileDrawer && !mobileDrawer.hidden) {
      e.preventDefault();
      closeMobileDrawer(true);
    }
  });

  document.addEventListener("click", (e) => {
    if (!menu || menu.hidden) return;
    const target = e.target as Node | null;
    if (!target) return;
    if (menu.contains(target) || trigger?.contains(target)) return;
    if ((target as Element).closest?.("[data-open-projects]")) return;
    closeMegaMenu(false);
  });
}

function initNewsletter(): void {
  const shell = document.querySelector<HTMLElement>("[data-newsletter]");
  if (!shell) return;

  const endpoint = shell.dataset.endpoint ?? "";
  const sitekey = shell.dataset.sitekey ?? "";
  const form = shell.querySelector<HTMLFormElement>("[data-nl-form]");
  const emailInput = shell.querySelector<HTMLInputElement>("[data-nl-email]");
  const submitBtn = shell.querySelector<HTMLButtonElement>("[data-nl-submit]");
  const submitLabel = shell.querySelector<HTMLElement>("[data-nl-submit-label]");
  const submitArrow = shell.querySelector<HTMLElement>("[data-nl-submit-arrow]");
  const emailError = shell.querySelector<HTMLElement>("[data-nl-email-error]");
  const emailErrorText = shell.querySelector<HTMLElement>("[data-nl-email-error-text]");
  const captchaBox = shell.querySelector<HTMLElement>("[data-nl-turnstile]");
  const captchaHint = shell.querySelector<HTMLElement>("[data-nl-captcha-hint]");
  const serverError = shell.querySelector<HTMLElement>("[data-nl-server-error]");
  const serverErrorText = shell.querySelector<HTMLElement>("[data-nl-server-error-text]");
  const successBox = shell.querySelector<HTMLElement>("[data-nl-success]");
  const consent = shell.querySelector<HTMLInputElement>("[data-nl-consent]");
  const website = shell.querySelector<HTMLInputElement>("[data-nl-website]");
  const resetBtn = shell.querySelector<HTMLButtonElement>("[data-nl-reset]");

  if (!form || !emailInput || !submitBtn || !captchaBox || !consent || !website) return;
  if (shell.dataset.enabled !== "true" || !endpoint || !sitekey) return;

  let turnstileToken = "";
  let widgetId: string | undefined;
  let isSubmitting = false;

  function syncButtonState(): void {
    if (!submitBtn || !submitLabel || !submitArrow) return;
    if (isSubmitting) {
      submitBtn.disabled = true;
      submitBtn.setAttribute("aria-busy", "true");
      submitLabel.innerHTML = '<span class="v2-spinner" aria-hidden="true"></span> sending…';
      submitArrow.hidden = true;
      return;
    }
    submitBtn.removeAttribute("aria-busy");
    submitLabel.textContent = "subscribe";
    submitArrow.hidden = false;
    submitBtn.disabled = turnstileToken === "" || !consent?.checked;
  }

  function showEmailError(msg: string): void {
    if (!emailInput || !emailError || !emailErrorText) return;
    emailErrorText.textContent = msg;
    emailError.hidden = false;
    emailInput.setAttribute("aria-invalid", "true");
    emailInput.setAttribute("aria-describedby", "newsletter-email-error");
  }

  function clearEmailError(): void {
    if (!emailInput || !emailError) return;
    emailError.hidden = true;
    emailInput.setAttribute("aria-invalid", "false");
    emailInput.removeAttribute("aria-describedby");
  }

  function showServerError(msg: string): void {
    if (!serverError || !serverErrorText) return;
    serverErrorText.textContent = msg;
    serverError.hidden = false;
  }

  function clearServerError(): void {
    if (!serverError) return;
    serverError.hidden = true;
  }

  function renderTurnstile(): void {
    if (!window.turnstile || !captchaBox || widgetId !== undefined) return;
    if (!sitekey || sitekey.startsWith("TODO")) {
      if (captchaHint) {
        captchaHint.textContent = "turnstile site key is not configured for this environment yet.";
        captchaHint.hidden = false;
      }
      return;
    }
    widgetId = window.turnstile.render(captchaBox, {
      sitekey,
      action: "subscribe",
      theme: "dark",
      size: "compact",
      callback: (token: string) => {
        turnstileToken = token;
        if (captchaHint) captchaHint.hidden = true;
        clearServerError();
        syncButtonState();
      },
      "expired-callback": () => {
        turnstileToken = "";
        if (captchaHint) {
          captchaHint.textContent = "security check expired. please verify again.";
          captchaHint.hidden = false;
        }
        syncButtonState();
      },
      "error-callback": () => {
        turnstileToken = "";
        if (captchaHint) {
          captchaHint.textContent = "security check could not be completed. please retry.";
          captchaHint.hidden = false;
        }
        syncButtonState();
      },
    });
  }

  // Wait for Cloudflare Turnstile api.js (loaded with async defer).
  if (window.turnstile) {
    renderTurnstile();
  } else {
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (window.turnstile) {
        window.clearInterval(timer);
        renderTurnstile();
      } else if (attempts >= 100) {
        window.clearInterval(timer);
        if (captchaHint) {
          captchaHint.textContent = "security check failed to load. please refresh or check your connection.";
          captchaHint.hidden = false;
        }
      }
    }, 100);
  }

  emailInput.addEventListener("input", () => {
    if (emailInput.getAttribute("aria-invalid") === "true" && isValidEmail(emailInput.value.trim())) {
      clearEmailError();
    }
    clearServerError();
  });

  consent.addEventListener("change", syncButtonState);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    clearServerError();
    const email = emailInput.value.trim();

    if (!isValidEmail(email)) {
      showEmailError("error: enter a valid email address, such as you@example.com.");
      emailInput.focus();
      return;
    }
    clearEmailError();

    if (!turnstileToken) {
      if (captchaHint) {
        captchaHint.textContent = "you can subscribe once the security check is complete.";
        captchaHint.hidden = false;
      }
      syncButtonState();
      return;
    }

    const payload = newsletterPayload(email, turnstileToken, consent.checked, website.value);
    if (!payload) {
      showServerError("please enter a valid email, agree to processing and complete the security check.");
      return;
    }
    isSubmitting = true;
    syncButtonState();

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      });

      if (await acceptedNewsletterReceipt(response)) {
        form.hidden = true;
        if (successBox) successBox.hidden = false;
        turnstileToken = "";
        emailInput.value = "";
        consent.checked = false;
        return;
      }

      const message = newsletterError(response.status);
      showServerError(message);
      turnstileToken = "";
      if (widgetId !== undefined) window.turnstile?.reset(widgetId);
      if (captchaHint) {
        captchaHint.textContent = "please complete the security check to try again.";
        captchaHint.hidden = false;
      }
    } catch {
      showServerError("network error: could not reach the subscription service. please try again.");
      turnstileToken = "";
      if (widgetId !== undefined) window.turnstile?.reset(widgetId);
    } finally {
      isSubmitting = false;
      syncButtonState();
    }
  });

  resetBtn?.addEventListener("click", () => {
    if (successBox) successBox.hidden = true;
    form.hidden = false;
    emailInput.value = "";
    consent.checked = false;
    website.value = "";
    clearEmailError();
    clearServerError();
    turnstileToken = "";
    if (widgetId !== undefined) window.turnstile?.reset(widgetId);
    if (captchaHint) {
      captchaHint.textContent = "you can subscribe once the security check is complete.";
      captchaHint.hidden = false;
    }
    syncButtonState();
    emailInput.focus();
  });

  syncButtonState();
}

initNavigation();
initNewsletter();
