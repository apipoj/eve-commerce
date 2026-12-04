import { isOwnerPrincipal } from "@/lib/admin/identity";
import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { shopperIdFromContext } from "@/agent/lib/shopper";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";

function presentCart(cart: Awaited<ReturnType<ReturnType<typeof appCheckout>["getCart"]>>) {
  return {
    items: cart.items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      nameTh: item.nameTh,
      nameEn: item.nameEn,
      quantity: item.quantity,
      unitPriceThb: formatThb(item.priceThbSatang),
      lineTotalThb: formatThb(item.priceThbSatang * item.quantity),
      stock: item.stock,
    })),
    subtotalThb: formatThb(cart.subtotalThbSatang),
    subtotalThbSatang: cart.subtotalThbSatang,
  };
}

const cart_get = defineTool({
  description: "Show the current shopper's cart, including Thai and English names, quantities, THB totals, and remaining stock.",
  inputSchema: z.strictObject({}),
  async execute(_input, ctx) {
    const cart = await appCheckout().getCart(shopperIdFromContext(ctx));
    return presentCart(cart);
  },
});

const cart_add = defineTool({
  description:
    "Add a first-party catalog product to the current shopper's cart, or increase the quantity already in the cart. Fails when the requested quantity exceeds stock.",
  inputSchema: z.strictObject({
    productId: z.string().trim().min(1),
    quantity: z.number().int().min(1).max(99).default(1),
  }),
  async execute({ productId, quantity }, ctx) {
    const result = await appCheckout().addToCart(shopperIdFromContext(ctx), productId, quantity);
    if (!result.ok) return result;
    return presentCart(result.value);
  },
});

const cart_set = defineTool({
  description:
    "Set the quantity of a product in the current shopper's cart. Quantity 0 removes the line. Fails when the quantity exceeds stock.",
  inputSchema: z.strictObject({
    productId: z.string().trim().min(1),
    quantity: z.number().int().min(0).max(99),
  }),
  async execute({ productId, quantity }, ctx) {
    const result = await appCheckout().setCartItem(shopperIdFromContext(ctx), productId, quantity);
    if (!result.ok) return result;
    return presentCart(result.value);
  },
});

const cart_clear = defineTool({
  description: "Remove every item from the current shopper's cart. Does not cancel orders already placed.",
  inputSchema: z.strictObject({}),
  async execute(_input, ctx) {
    const result = await appCheckout().clearCart(shopperIdFromContext(ctx));
    if (!result.ok) return result;
    return presentCart(result.value);
  },
});

export default defineDynamic((ctx) => {
  if (isOwnerPrincipal(ctx.session.auth.current ?? ctx.session.auth.initiator)) return null;
  return {
    "cart-get": cart_get,
    "cart-add": cart_add,
    "cart-set": cart_set,
    "cart-clear": cart_clear,
  };
});
