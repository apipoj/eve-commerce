"use server";

import { revalidatePath } from "next/cache";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cartUnitCount } from "@/lib/commerce/cart-count";

export async function readGuestCart() {
  const shopperId = await getOrSetGuestId();
  const cart = await appCheckout().getCart(shopperId);
  return {
    items: cart.items.map(({ priceThbSatang, ...item }) => ({
      ...item,
      unitPriceThb: formatThb(priceThbSatang),
      lineTotalThb: formatThb(priceThbSatang * item.quantity),
    })),
    subtotalThb: formatThb(cart.subtotalThbSatang),
    subtotalThbSatang: cart.subtotalThbSatang,
  };
}

function revalidateCartPaths(productId: string) {
  revalidatePath("/shop", "layout");
  revalidatePath("/en/shop", "layout");
  revalidatePath("/cart");
  revalidatePath("/en/cart");
  revalidatePath(`/shop/${productId}`);
  revalidatePath(`/en/shop/${productId}`);
}

export async function addProductToCart(productId: string, quantity = 1) {
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().addToCart(shopperId, productId, quantity);
  if (result.ok) {
    revalidateCartPaths(productId);
    return { ...result, count: cartUnitCount(result.value.items) };
  }
  return result;
}

export async function setProductCartQuantity(productId: string, quantity: number) {
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().setCartItem(shopperId, productId, quantity);
  if (result.ok) {
    revalidateCartPaths(productId);
    return { ...result, count: cartUnitCount(result.value.items) };
  }
  return result;
}
