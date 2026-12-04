import { z } from "zod";
import { orderReference } from "../storefront/order-reference.ts";

const namedProduct = z.object({ nameTh: z.string().min(1) });
const actionInput = z.object({
  orderId: z.string().optional(),
  expected: namedProduct.optional(),
  expectedProducts: z.array(namedProduct).optional(),
});

export function auditTargetLabel(action: { targetType: string; targetId: string; before: unknown; input: unknown; }) {
  const wrapped = z.object({ toolInput: z.unknown() }).safeParse(action.input);
  const input = actionInput.safeParse(wrapped.success && wrapped.data.toolInput !== undefined ? wrapped.data.toolInput : action.input);
  if (input.success && input.data.orderId) return `ออเดอร์ ${orderReference(input.data.orderId)}`;
  if (action.targetType === "order") return `ออเดอร์ ${orderReference(action.targetId)}`;
  const before = namedProduct.safeParse(action.before);
  if (before.success) return before.data.nameTh;
  const products = z.array(namedProduct).safeParse(action.before);
  const names = products.success && products.data.length ? products.data : input.success
    ? input.data.expectedProducts ?? (input.data.expected ? [input.data.expected] : []) : [];
  return names.length ? names.map((p) => p.nameTh).join(", ") : `รายการ ${action.targetId}`;
}
