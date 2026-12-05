export type ChatProduct = {
  id: string;
  sku: string;
  category: string;
  nameTh: string;
  nameEn: string;
  priceThb: string;
  stock: number;
};

export type ChatCartSummary = {
  items: {
    productId: string;
    nameTh: string;
    nameEn: string;
    quantity: number;
    lineTotalThb: string;
  }[];
  subtotalThb: string;
};

export type ChatOrderSummary = {
  orderId: string;
  status: string;
  totalThb?: string;
  paymentUrl?: string;
  paidAtLocal?: string | null;
  timeZone?: string;
};

export type ToolPartView = {
  type: "tool";
  name: string;
  label?: string;
  hidden?: true;
  state: string;
  output?: unknown;
};

const TOOL_LABELS: Record<string, string> = {
  "catalog-search": "ค้นแคตตาล็อก",
  "catalog-get": "ดูสินค้า",
  "catalog-compare": "เทียบสินค้า",
  "cart-add": "ใส่ตะกร้า",
  "cart-get": "ดูตะกร้า",
  "cart-set": "ปรับตะกร้า",
  "cart-clear": "ล้างตะกร้า",
  "create-order": "สร้างออเดอร์",
  "get-payment-link": "ลิงก์ชำระเงิน",
  "get-order-status": "สถานะออเดอร์",
  "list-my-orders": "รายการออเดอร์",
};

// [finished, in progress]
const TOOL_LABELS_EN: Record<string, [string, string]> = {
  "catalog-search": ["Searched the catalog", "Searching the catalog"],
  "catalog-get": ["Viewed a product", "Viewing a product"],
  "catalog-compare": ["Compared products", "Comparing products"],
  "cart-add": ["Added to cart", "Adding to cart"],
  "cart-get": ["Viewed the cart", "Viewing the cart"],
  "cart-set": ["Updated the cart", "Updating the cart"],
  "cart-clear": ["Cleared the cart", "Clearing the cart"],
  "create-order": ["Created the order", "Creating the order"],
  "get-payment-link": ["Payment link", "Getting the payment link"],
  "get-order-status": ["Order status", "Checking the order status"],
  "list-my-orders": ["Order list", "Listing your orders"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function productFromUnknown(value: unknown): ChatProduct | null {
  if (!isRecord(value)) return null;
  const id = asString(value.id) ?? asString(value.productId);
  const nameTh = asString(value.nameTh);
  const nameEn = asString(value.nameEn);
  const priceThb = asString(value.priceThb);
  const sku = asString(value.sku) ?? "";
  const category = asString(value.category) ?? "";
  const stock = asNumber(value.stock);
  if (!id || !nameTh || !nameEn || !priceThb || stock == null) return null;
  return { id, sku, category, nameTh, nameEn, priceThb, stock };
}

function orderFromUnknown(value: unknown): ChatOrderSummary | null {
  if (!isRecord(value)) return null;
  const orderId = asString(value.orderId);
  const status = asString(value.status);
  if (!orderId || !status) return null;
  return {
    orderId,
    status,
    totalThb: asString(value.totalThb),
    paymentUrl: asString(value.paymentUrl),
    paidAtLocal: asString(value.paidAtLocal) ?? (value.paidAtLocal === null ? null : undefined),
    timeZone: asString(value.timeZone),
  };
}

function cartFromUnknown(value: unknown): ChatCartSummary | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.items) || !asString(value.subtotalThb)) return null;
  const items = value.items.flatMap((item) => {
    if (!isRecord(item)) return [];
    const productId = asString(item.productId) ?? "";
    const nameTh = asString(item.nameTh);
    const nameEn = asString(item.nameEn);
    const quantity = asNumber(item.quantity);
    const lineTotalThb = asString(item.lineTotalThb);
    if (!nameTh || !nameEn || quantity == null || !lineTotalThb) return [];
    return [{ productId, nameTh, nameEn, quantity, lineTotalThb }];
  });
  return { items, subtotalThb: asString(value.subtotalThb) ?? "" };
}

export function toolCaption(part: ToolPartView, locale: "th" | "en" = "th"): string | null {
  if (part.hidden) return null;
  const english = locale === "en" ? TOOL_LABELS_EN[part.name] : undefined;
  if (english) return part.state === "streaming" ? english[1] : english[0];
  const label = TOOL_LABELS[part.name] ?? part.label ?? part.name;
  if (!label) return null;
  return part.state === "streaming" ? `กำลัง${label}` : label;
}

export function uniqueToolCaptions(parts: readonly ToolPartView[], locale: "th" | "en" = "th"): string[] {
  const labels: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const label = toolCaption(part, locale);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    labels.push(label);
  }
  return labels;
}

export function productsFromTools(parts: readonly ToolPartView[]): ChatProduct[] {
  const products: ChatProduct[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    if (part.state === "streaming") continue;
    if (!part.name.startsWith("catalog-")) continue;
    const output = part.output;
    const records: unknown[] = [];
    if (isRecord(output) && Array.isArray(output.products)) records.push(...output.products);
    if (isRecord(output) && output.product) records.push(output.product);
    for (const record of records) {
      const product = productFromUnknown(record);
      if (!product || seen.has(product.id)) continue;
      seen.add(product.id);
      products.push(product);
    }
  }
  return products;
}

export function cartsFromTools(parts: readonly ToolPartView[]): ChatCartSummary[] {
  const carts: ChatCartSummary[] = [];
  for (const part of parts) {
    if (part.state === "streaming" || !part.name.startsWith("cart-")) continue;
    const cart = cartFromUnknown(part.output);
    if (cart) carts.push(cart);
  }
  return carts;
}

export function ordersFromTools(parts: readonly ToolPartView[]): ChatOrderSummary[] {
  const orders: ChatOrderSummary[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    if (part.state === "streaming") continue;
    if (!["create-order", "get-payment-link", "get-order-status", "list-my-orders"].includes(part.name)) {
      continue;
    }
    const output = part.output;
    const records: unknown[] = [];
    if (isRecord(output) && Array.isArray(output.orders)) records.push(...output.orders);
    if (isRecord(output)) records.push(output);
    for (const record of records) {
      const order = orderFromUnknown(record);
      if (!order) continue;
      const existing = orders.findIndex((row) => row.orderId === order.orderId);
      if (existing >= 0) {
        const previous = orders[existing];
        orders[existing] = {
          ...previous,
          ...order,
          paymentUrl: order.paymentUrl ?? previous?.paymentUrl,
          totalThb: order.totalThb ?? previous?.totalThb,
          paidAtLocal: order.paidAtLocal ?? previous?.paidAtLocal,
          timeZone: order.timeZone ?? previous?.timeZone,
        };
        continue;
      }
      seen.add(order.orderId);
      orders.push(order);
    }
  }
  return orders;
}
