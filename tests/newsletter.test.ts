import { strict as assert } from "node:assert";
import { test } from "node:test";
import { acceptedNewsletterReceipt, newsletterError, newsletterPayload } from "../src/lib/newsletter.ts";

test("explicit newsletter-specific consent and honeypot gate exact API payload",()=>{
  assert.deepEqual(newsletterPayload("fixture@example.invalid","fixture-token",true,""),{email:"fixture@example.invalid",domain:"pyrlyn.dev",consent:true,consent_version:"newsletter-interest-v1",website:"",turnstileToken:"fixture-token"});
  assert.equal(newsletterPayload("fixture@example.invalid","fixture-token",false,""),null);
  assert.equal(newsletterPayload("fixture@example.invalid","fixture-token",true,"bot"),null);
  assert.equal(newsletterPayload("fixture@example.invalid","",true,""),null);
  assert.equal(newsletterPayload("not-email","fixture-token",true,""),null);
});
test("only 202 with ok true is a neutral receipt, backend error strings not reflected",async()=>{
  assert.equal(await acceptedNewsletterReceipt(Response.json({ok:true},{status:202})),true);
  assert.equal(await acceptedNewsletterReceipt(Response.json({ok:true},{status:200})),false);
  assert.equal(await acceptedNewsletterReceipt(Response.json({ok:false},{status:202})),false);
  assert.equal(await acceptedNewsletterReceipt(new Response("x",{status:202})),false);
  assert.match(newsletterError(429),/too many/);
  assert.doesNotMatch(newsletterError(503),/inbox|confirmation link/);
});
