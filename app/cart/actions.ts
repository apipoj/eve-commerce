"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { appCheckout } from "@/lib/commerce/app-checkout";

export async function updateCartItemAction(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const shopperId = await getOrSetGuestId();
  await appCheckout().setCartItem(shopperId, productId, quantity);
  revalidatePath("/cart");
}

export async function createOrderAction(formData: FormData) {
  const address = String(formData.get("deliveryAddress") ?? "");
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().createOrder(shopperId, address);
  if (!result.ok) {
    redirect(`/cart?error=${encodeURIComponent(result.message)}`);
  }
  const token = new URL(result.value.paymentUrl).pathname.split("/").pop();
  redirect(`/pay/${token}`);
}
