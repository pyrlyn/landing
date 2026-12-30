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
