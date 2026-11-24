import { createHmac, timingSafeEqual } from "node:crypto";

export const defaultPaymentLinkTtlSeconds = 60 * 60 * 24;

export type PaymentLinkPayload = {
  exp: number;
  orderId: string;
};

export type PaymentLinkVerifyResult =
  | { ok: true; payload: PaymentLinkPayload }
  | { ok: false; reason: "invalid" | "expired" };

export function assertPaymentLinkSecret(secret: string) {
  if (secret.trim().length < 32) {
    throw new Error("PAYMENT_LINK_SECRET must contain at least 32 characters.");
  }
  return secret;
}

export function signPaymentLink(
  orderId: string,
  secret: string,
  options?: { now?: Date; ttlSeconds?: number },
) {
  assertPaymentLinkSecret(secret);
  const now = options?.now ?? new Date();
  const ttlSeconds = options?.ttlSeconds ?? defaultPaymentLinkTtlSeconds;
  const payload: PaymentLinkPayload = {
    exp: Math.floor(now.getTime() / 1000) + ttlSeconds,
    orderId,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function paymentLinkUrl(origin: string, token: string) {
  return `${origin.replace(/\/$/, "")}/pay/${encodeURIComponent(token)}`;
}

export function verifyPaymentLink(
  token: string,
  secret: string,
  options?: { now?: Date },
): PaymentLinkVerifyResult {
  assertPaymentLinkSecret(secret);
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false, reason: "invalid" };
  const [body, signature] = parts;
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const actual = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actual.length !== expectedBuf.length || !timingSafeEqual(actual, expectedBuf)) {
    return { ok: false, reason: "invalid" };
  }
  let payload: PaymentLinkPayload;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as PaymentLinkPayload;
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (!payload.orderId || typeof payload.orderId !== "string" || typeof payload.exp !== "number") {
    return { ok: false, reason: "invalid" };
  }
  const nowSeconds = Math.floor((options?.now ?? new Date()).getTime() / 1000);
  if (payload.exp <= nowSeconds) return { ok: false, reason: "expired" };
  return { ok: true, payload };
}
