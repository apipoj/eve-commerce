"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { getLocale } from "@/lib/i18n/server";
import { localePath } from "@/lib/i18n/locale";

export async function updateCartItemAction(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const shopperId = await getOrSetGuestId();
  await appCheckout().setCartItem(shopperId, productId, quantity);
  revalidatePath("/cart");
  revalidatePath("/en/cart");
}

export async function createOrderAction(formData: FormData) {
  const address = String(formData.get("deliveryAddress") ?? "");
  const locale = await getLocale();
  const shopperId = await getOrSetGuestId();
  const result = await appCheckout().createOrder(shopperId, address);
  if (!result.ok) {
    redirect(`${localePath(locale, "/cart")}?error=${encodeURIComponent(result.message)}`);
  }
  const token = new URL(result.value.paymentUrl).pathname.split("/").pop();
  redirect(localePath(locale, `/pay/${token}`));
}
