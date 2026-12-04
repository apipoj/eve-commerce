"use server";

import { revalidatePath } from "next/cache";
import { appCheckout } from "@/lib/commerce/app-checkout";

export async function markDemoPaymentPaid(token: string) {
  const result = await appCheckout().markOrderPaidByToken(token);
  revalidatePath(`/pay/${encodeURIComponent(token)}`);
  revalidatePath(`/en/pay/${encodeURIComponent(token)}`);
  return result;
}
