import { NewsletterVerificationError } from "./newsletter.ts";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileOptions {
  sitekey: string;
  action: "subscribe";
  theme: "light" | "dark" | "auto";
  size: "compact";
  appearance: "interaction-only";
  execution: "execute";
  retry: "never";
  "refresh-expired": "never";
  "refresh-timeout": "never";
  "response-field": false;
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
  "timeout-callback": () => void;
  "unsupported-callback": () => void;
}

export interface TurnstileApi {
  ready: (callback: () => void) => void;
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  execute: (container: HTMLElement) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window { turnstile?: TurnstileApi; }
}

// Nothing is downloaded until load() is called by a validated form attempt.
// A failed script is removed, and a later explicit click can load it again.
export function createTurnstileLoader(
  doc: Document,
  getApi: () => TurnstileApi | undefined,
  timeoutMs = 10_000,
): () => Promise<TurnstileApi> {
  let loading: Promise<TurnstileApi> | undefined;
  return () => {
    if (loading) return loading;
    const existing = getApi();
    loading = new Promise<TurnstileApi>((resolve, reject) => {
      let script: HTMLScriptElement | undefined;
      let settled = false;
      const finish = (api?: TurnstileApi) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (api) resolve(api);
        else {
          script?.remove();
          reject(new NewsletterVerificationError("security check failed to load. please check your connection and try again."));
        }
      };
      const timer = setTimeout(() => finish(), timeoutMs);
      function ready() {
        const api = getApi();
        if (!api) { finish(); return; }
        try { api.ready(() => finish(api)); } catch { finish(); }
      }
      if (existing) { ready(); return; }
      script = doc.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.addEventListener("load", ready, { once: true });
      script.addEventListener("error", () => finish(), { once: true });
      doc.head.append(script);
    }).catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
    return loading;
  };
}

// Use a fresh widget/attempt; consume only the first callback. Removing the widget
// on success, failure or cancellation prevents a late callback affecting a retry.
export function requestTurnstileToken(
  api: TurnstileApi,
  container: HTMLElement,
  sitekey: string,
  signal: AbortSignal,
  timeoutMs = 180_000,
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    let widgetId: string | undefined;
    let settled = false;
    const timer = setTimeout(() => fail("security check timed out. please try again."), timeoutMs);
    function cleanup(): void {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      if (widgetId !== undefined) {
        try { api.remove(widgetId); } catch { /* Already removed by the provider. */ }
        widgetId = undefined;
      }
    }
    function fail(message: string): void {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new NewsletterVerificationError(message));
    }
    function abort(): void { fail("security check cancelled."); }
    if (signal.aborted) { abort(); return; }
    signal.addEventListener("abort", abort, { once: true });
    try {
      widgetId = api.render(container, {
        sitekey,
        action: "subscribe",
        theme: "dark",
        size: "compact",
        appearance: "interaction-only",
        execution: "execute",
        retry: "never",
        "refresh-expired": "never",
        "refresh-timeout": "never",
        "response-field": false,
        callback(token) {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(token);
        },
        "error-callback": () => fail("security check could not be completed. please retry."),
        "expired-callback": () => fail("security check expired. please verify again."),
        "timeout-callback": () => fail("security check timed out. please try again."),
        "unsupported-callback": () => fail("security check is not supported by this browser. please try another browser."),
      });
      // The vendor may invoke a callback synchronously during render.
      if (settled) { cleanup(); return; }
      api.execute(container);
    } catch {
      fail("security check could not be completed. please retry.");
    }
  });
}
