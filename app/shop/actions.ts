"use server";

import { revalidatePath } from "next/cache";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cartUnitCount } from "@/lib/commerce/cart-count";

export async function addProductToCart(productId: string, quantity = 1) {
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().addToCart(shopperId, productId, quantity);
  if (result.ok) {
    revalidatePath("/shop", "layout");
    revalidatePath("/en/shop", "layout");
    revalidatePath("/cart");
    revalidatePath("/en/cart");
    revalidatePath(`/shop/${productId}`);
    revalidatePath(`/en/shop/${productId}`);
    return { ...result, count: cartUnitCount(result.value.items) };
  }
  return result;
}
