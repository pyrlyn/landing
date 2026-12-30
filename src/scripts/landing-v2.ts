export {};
import { isValidEmail } from "../lib/email.ts";
import { createNewsletterFlow, NewsletterVerificationError, type NewsletterPhase } from "../lib/newsletter.ts";
import { createTurnstileLoader, requestTurnstileToken } from "../lib/turnstile.ts";
// Client-side interactivity for Pyrlyn company landing v2:
// 1. Accessible projects mega-menu + mobile drawer (aria-expanded, Esc, scrim click, focus return)
// 2. Newsletter form with deferred Cloudflare Turnstile, client validation, double-submit guard,
//    neutral receipt, and server/network error handling.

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
  const spinner = shell.querySelector<HTMLElement>("[data-nl-spinner]");
  const emailError = shell.querySelector<HTMLElement>("[data-nl-email-error]");
  const emailErrorText = shell.querySelector<HTMLElement>("[data-nl-email-error-text]");
  const captchaBox = shell.querySelector<HTMLElement>("[data-nl-turnstile]");
  const verification = shell.querySelector<HTMLElement>("[data-nl-verification]");
  const serverError = shell.querySelector<HTMLElement>("[data-nl-server-error]");
  const serverErrorText = shell.querySelector<HTMLElement>("[data-nl-server-error-text]");
  const successBox = shell.querySelector<HTMLElement>("[data-nl-success]");
  const consent = shell.querySelector<HTMLInputElement>("[data-nl-consent]");
  const website = shell.querySelector<HTMLInputElement>("[data-nl-website]");
  const resetBtn = shell.querySelector<HTMLButtonElement>("[data-nl-reset]");

  if (!form || !emailInput || !submitBtn || !captchaBox || !consent || !website) return;
  if (shell.dataset.enabled !== "true" || !endpoint || !sitekey) return;

  const loadTurnstile = createTurnstileLoader(document, () => window.turnstile);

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
    if (serverError) serverError.hidden = true;
  }

  function syncPhase(phase: NewsletterPhase): void {
    if (!submitBtn || !submitLabel || !submitArrow || !emailInput || !consent || !form) return;
    const busy = phase === "checking" || phase === "sending";
    submitBtn.disabled = busy || phase === "received";
    if (busy) submitBtn.setAttribute("aria-busy", "true");
    else submitBtn.removeAttribute("aria-busy");
    submitLabel.textContent = phase === "checking" ? "checking…" : phase === "sending" ? "sending…" : "subscribe";
    submitArrow.hidden = busy;
    if (spinner) spinner.hidden = !busy;
    // Keep fields editable while checking; an edit cancels the pending attempt.
    // Once the request has been sent, freeze them until the response arrives.
    emailInput.disabled = phase === "sending";
    consent.disabled = phase === "sending";
    if (verification) verification.hidden = phase !== "checking";
    if (phase === "received") {
      form.hidden = true;
      emailInput.value = "";
      consent.checked = false;
      if (successBox) { successBox.hidden = false; successBox.focus(); }
    }
  }

  const flow = createNewsletterFlow({
    readDraft: () => ({ email: emailInput.value.trim(), consent: consent.checked, website: website.value }),
    async verify(signal) {
      const api = await loadTurnstile();
      if (signal.aborted) throw new NewsletterVerificationError("security check cancelled.");
      return requestTurnstileToken(api, captchaBox, sitekey, signal);
    },
    post: (payload) => fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    }),
    onPhase: syncPhase,
    onIssue(kind, message) {
      if (kind === "email") { showEmailError(message); emailInput.focus(); }
      else {
        showServerError(message);
        if (kind === "consent") consent.focus();
      }
    },
  });

  emailInput.addEventListener("input", () => {
    flow.invalidate();
    if (emailInput.getAttribute("aria-invalid") === "true" && isValidEmail(emailInput.value.trim())) clearEmailError();
    clearServerError();
  });

  consent.addEventListener("change", () => { flow.invalidate(); clearServerError(); });
  website.addEventListener("input", () => flow.invalidate());
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // Ignore a duplicate click without clearing any pending verification UI.
    if (submitBtn.disabled) return;
    clearEmailError();
    clearServerError();
    void flow.submit();
  });

  resetBtn?.addEventListener("click", () => {
    if (successBox) successBox.hidden = true;
    form.hidden = false;
    emailInput.value = "";
    consent.checked = false;
    website.value = "";
    clearEmailError();
    clearServerError();
    flow.reset();
    emailInput.focus();
  });

  syncPhase("idle");
}

initNavigation();
initNewsletter();
