import { isValidEmail } from "./email.ts";
export const NEWSLETTER_CONSENT_VERSION = "newsletter-interest-v1";
export function newsletterPayload(email: string, token: string, consent: boolean, website: string) {
  if (!isValidEmail(email) || email.length > 254 || !consent || website !== "" || !/^[\x21-\x7e]{1,2048}$/.test(token)) return null;
  return {email,domain:"pyrlyn.dev",consent:true,consent_version:NEWSLETTER_CONSENT_VERSION,website,turnstileToken:token} as const;
}
export async function acceptedNewsletterReceipt(response: Response): Promise<boolean> {
  if (response.status !== 202) return false;
  try { const data: unknown = await response.json(); return !!data && typeof data === "object" && (data as {ok?:unknown}).ok === true; }
  catch { return false; }
}
export function newsletterError(status: number): string {
  if (status === 429) return "too many requests. please wait a minute and try again.";
  if (status === 400) return "check your email address and consent, then try again.";
  if (status === 403) return "security verification failed. please complete the check again.";
  return "could not confirm receipt of your request. please try again.";
}

export interface NewsletterDraft {
  email: string;
  consent: boolean;
  website: string;
}
export type NewsletterPhase = "idle" | "checking" | "sending" | "received";
export type NewsletterIssue = "email" | "consent" | "verification" | "request";

export class NewsletterVerificationError extends Error {}

interface NewsletterFlowDependencies {
  readDraft: () => NewsletterDraft;
  verify: (signal: AbortSignal) => Promise<string>;
  post: (payload: NonNullable<ReturnType<typeof newsletterPayload>>) => Promise<Response>;
  onPhase: (phase: NewsletterPhase) => void;
  onIssue: (kind: NewsletterIssue, message: string) => void;
}

// Owns a single attempt from the initial click to server receipt. Input changes while
// checking invalidate that attempt, even if the vendor or network calls back later.
export function createNewsletterFlow(deps: NewsletterFlowDependencies) {
  let phase: NewsletterPhase = "idle";
  let generation = 0;
  let active: AbortController | undefined;

  function transition(next: NewsletterPhase): void {
    phase = next;
    deps.onPhase(next);
  }

  function invalidate(): void {
    if (phase !== "checking") return;
    generation += 1;
    active?.abort();
    active = undefined;
    transition("idle");
  }

  async function submit(): Promise<void> {
    if (phase !== "idle") return;
    const draft = deps.readDraft();
    if (!isValidEmail(draft.email) || draft.email.length > 254) {
      deps.onIssue("email", "error: enter a valid email address, such as you@example.com.");
      return;
    }
    if (!draft.consent) {
      deps.onIssue("consent", "please agree to processing your email before subscribing.");
      return;
    }
    if (draft.website !== "") {
      deps.onIssue("request", "could not confirm receipt of your request. please try again.");
      return;
    }

    const attempt = ++generation;
    const abort = new AbortController();
    active = abort;
    transition("checking");
    let token: string;
    try {
      token = await deps.verify(abort.signal);
    } catch (error) {
      if (generation !== attempt || abort.signal.aborted) return;
      active = undefined;
      transition("idle");
      deps.onIssue("verification", error instanceof NewsletterVerificationError
        ? error.message : "security check could not be completed. please retry.");
      return;
    }
    if (generation !== attempt || abort.signal.aborted) return;
    const current = deps.readDraft();
    if (current.email !== draft.email || current.consent !== draft.consent || current.website !== draft.website) {
      invalidate();
      return;
    }
    const payload = newsletterPayload(current.email, token, current.consent, current.website);
    active = undefined;
    if (!payload) {
      transition("idle");
      deps.onIssue("verification", "security check could not be completed. please retry.");
      return;
    }
    transition("sending");
    try {
      const response = await deps.post(payload);
      if (await acceptedNewsletterReceipt(response)) {
        transition("received");
        return;
      }
      transition("idle");
      deps.onIssue("request", newsletterError(response.status));
    } catch {
      transition("idle");
      deps.onIssue("request", "network error: could not reach the subscription service. please try again.");
    }
  }

  function reset(): void {
    if (phase === "received") transition("idle");
  }

  return { submit, invalidate, reset };
}
