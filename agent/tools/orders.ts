import { isOwnerPrincipal } from "@/lib/admin/identity";
import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { shopperIdFromContext } from "@/agent/lib/shopper";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { presentOrderListItem, presentOrderStatus } from "@/lib/commerce/order-view";

const create_order = defineTool({
  description:
    "Create an unpaid order from the current shopper's cart, decrement stock, and return a signed mock payment URL. Requires a delivery address. Do not mark the order paid; the shopper pays only on the /pay page demo button. Payment links expire after 24 hours and can be reissued for unpaid orders with get-payment-link.",
  inputSchema: z.strictObject({
    deliveryAddress: z
      .string()
      .trim()
      .min(8)
      .max(500)
      .describe("The shopper's delivery address in Thailand, in Thai or English."),
  }),
  async execute({ deliveryAddress }, ctx) {
    const result = await appCheckout().createOrder(shopperIdFromContext(ctx), deliveryAddress);
    if (!result.ok) return result;
    return {
      orderId: result.value.orderId,
      status: result.value.status,
      totalThb: formatThb(result.value.totalThbSatang),
      paymentUrl: result.value.paymentUrl,
      note: "This is a mock payment link. The shopper marks the demo order paid only with the button on that page.",
    };
  },
});

const get_payment_link = defineTool({
  description:
    "Reissue a signed mock payment URL for an unpaid order that belongs to the current shopper. Links expire after 24 hours. Never mark an order paid.",
  inputSchema: z.strictObject({
    orderId: z.string().trim().min(1),
  }),
  async execute({ orderId }, ctx) {
    const result = await appCheckout().getPaymentLink(shopperIdFromContext(ctx), orderId);
    if (!result.ok) return result;
    return {
      orderId: result.value.orderId,
      status: result.value.status,
      paymentUrl: result.value.paymentUrl,
    };
  },
});

const get_order_status = defineTool({
  description: "Look up one of the current shopper's orders, including status, THB total, items, and delivery address.",
  inputSchema: z.strictObject({
    orderId: z.string().trim().min(1),
  }),
  async execute({ orderId }, ctx) {
    const result = await appCheckout().getOrder(shopperIdFromContext(ctx), orderId);
    if (!result.ok) return result;
    return presentOrderStatus(result.value);
  },
});

const list_my_orders = defineTool({
  description: "List the current shopper's orders with status and THB totals.",
  inputSchema: z.strictObject({}),
  async execute(_input, ctx) {
    const rows = await appCheckout().listOrders(shopperIdFromContext(ctx));
    return { orders: rows.map(presentOrderListItem) };
  },
});

export default defineDynamic((ctx) => {
  if (isOwnerPrincipal(ctx.session.auth.current ?? ctx.session.auth.initiator)) return null;
  return {
    "create-order": create_order,
    "get-payment-link": get_payment_link,
    "get-order-status": get_order_status,
    "list-my-orders": list_my_orders,
  };
});
