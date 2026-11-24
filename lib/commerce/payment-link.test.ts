import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { defaultPaymentLinkTtlSeconds, paymentLinkUrl, signPaymentLink, verifyPaymentLink } from "./payment-link.ts";

function testSecret() {
  return randomBytes(32).toString("hex");
}

test("signs and verifies a payment link with a generated secret", () => {
  const secret = testSecret();
  const now = new Date("2026-11-25T00:00:00.000Z");
  const token = signPaymentLink("ord_test", secret, { now });
  const result = verifyPaymentLink(token, secret, { now: new Date("2026-11-25T00:00:01.000Z") });
  assert.deepEqual(result, {
    ok: true,
    payload: { exp: Math.floor(now.getTime() / 1000) + defaultPaymentLinkTtlSeconds, orderId: "ord_test" },
  });
  assert.equal(
    paymentLinkUrl("http://127.0.0.1:3000", token),
    `http://127.0.0.1:3000/pay/${encodeURIComponent(token)}`,
  );
});

test("rejects a tampered token and a token signed with another secret", () => {
  const secret = testSecret();
  const token = signPaymentLink("ord_test", secret);
  const [body, signature] = token.split(".");
  assert.ok(body && signature);
  const tampered = verifyPaymentLink(`${body}.${signature.slice(0, -2)}aa`, secret);
  const wrongSecret = verifyPaymentLink(token, testSecret());
  assert.equal(tampered.ok, false);
  assert.equal(wrongSecret.ok, false);
  if (!tampered.ok) assert.equal(tampered.reason, "invalid");
  if (!wrongSecret.ok) assert.equal(wrongSecret.reason, "invalid");
});

test("rejects an expired payment link", () => {
  const secret = testSecret();
  const now = new Date("2026-11-25T00:00:00.000Z");
  const token = signPaymentLink("ord_test", secret, { now, ttlSeconds: 60 });
  assert.equal(verifyPaymentLink(token, secret, { now: new Date("2026-11-25T00:00:59.000Z") }).ok, true);
  const expired = verifyPaymentLink(token, secret, { now: new Date("2026-11-25T00:01:00.000Z") });
  assert.equal(expired.ok, false);
  if (!expired.ok) assert.equal(expired.reason, "expired");
});

test("rejects a short secret", () => {
  assert.throws(() => signPaymentLink("ord_test", "too-short"));
});
