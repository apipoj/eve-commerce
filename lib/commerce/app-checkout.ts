import { db } from "@/lib/db";
import { applicationOrigin } from "@/lib/environment/origin";
import { env } from "@/lib/environment/env";
import { createCheckout } from "@/lib/commerce/checkout";

export function appCheckout() {
  const secret = env.PAYMENT_LINK_SECRET;
  if (!secret) {
    throw new Error("Set PAYMENT_LINK_SECRET to sign mock payment links.");
  }
  return createCheckout(db, {
    origin: applicationOrigin(),
    paymentLinkSecret: secret,
  });
}
