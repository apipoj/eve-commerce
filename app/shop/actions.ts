"use server";

import { revalidatePath } from "next/cache";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { appCheckout } from "@/lib/commerce/app-checkout";

export async function addProductToCart(productId: string, quantity = 1) {
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().addToCart(shopperId, productId, quantity);
  if (result.ok) {
    revalidatePath("/cart");
    revalidatePath(`/shop/${productId}`);
  }
  return result;
}
