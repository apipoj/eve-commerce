import type { CallObservation } from "eve/events";

export type ChatProduct = {
  id: string;
  sku: string;
  category: string;
  nameTh: string;
  nameEn: string;
  priceThb: string;
  priceThbSatang?: number;
  descriptionTh?: string;
  descriptionEn?: string;
  stock: number;
};

export type ChatCartItem = {
  productId: string;
  sku?: string;
  nameTh: string;
  nameEn: string;
  quantity: number;
  unitPriceThb?: string;
  lineTotalThb: string;
  stock?: number;
};

export type ChatCartSummary = {
  items: ChatCartItem[];
  subtotalThb: string;
  subtotalThbSatang?: number;
};

export type ProductPresentationMode = "none" | "single" | "shortlist" | "compare";

export type ProductPresentation = {
  mode: ProductPresentationMode;
  products: ChatProduct[];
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
  const priceThbSatang = asNumber(value.priceThbSatang);
  const descriptionTh = asString(value.descriptionTh);
  const descriptionEn = asString(value.descriptionEn);
  return {
    id,
    sku,
    category,
    nameTh,
    nameEn,
    priceThb,
    ...(priceThbSatang != null ? { priceThbSatang } : {}),
    ...(descriptionTh ? { descriptionTh } : {}),
    ...(descriptionEn ? { descriptionEn } : {}),
    stock,
  };
}

function mergeChatProduct(existing: ChatProduct, incoming: ChatProduct): ChatProduct {
  return {
    ...existing,
    sku: incoming.sku || existing.sku,
    category: incoming.category || existing.category,
    priceThb: incoming.priceThb || existing.priceThb,
    priceThbSatang: incoming.priceThbSatang ?? existing.priceThbSatang,
    descriptionTh: incoming.descriptionTh ?? existing.descriptionTh,
    descriptionEn: incoming.descriptionEn ?? existing.descriptionEn,
    stock: incoming.stock,
  };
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

function nonnegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function cartFromUnknown(value: unknown): ChatCartSummary | null {
  if (!isRecord(value) || value.ok === false || value.error != null) return null;
  const subtotalThb = asString(value.subtotalThb);
  if (!Array.isArray(value.items) || !subtotalThb) return null;
  const { subtotalThbSatang } = value;
  if (subtotalThbSatang !== undefined && !nonnegativeInteger(subtotalThbSatang)) return null;

  const items: ChatCartItem[] = [];
  const productIds = new Set<string>();
  for (const item of value.items) {
    if (!isRecord(item)) return null;
    const productId = asString(item.productId);
    const nameTh = asString(item.nameTh);
    const nameEn = asString(item.nameEn);
    const { quantity, stock } = item;
    const lineTotalThb = asString(item.lineTotalThb);
    if (
      !productId || productIds.has(productId) || !nameTh || !nameEn || !lineTotalThb ||
      !nonnegativeInteger(quantity) || quantity === 0 ||
      (stock !== undefined && !nonnegativeInteger(stock))
    ) return null;
    const sku = asString(item.sku);
    const unitPriceThb = asString(item.unitPriceThb);
    if ((item.sku !== undefined && !sku) || (item.unitPriceThb !== undefined && !unitPriceThb)) return null;
    productIds.add(productId);
    items.push({
      productId,
      nameTh,
      nameEn,
      quantity,
      lineTotalThb,
      ...(sku ? { sku } : {}),
      ...(unitPriceThb ? { unitPriceThb } : {}),
      ...(stock != null ? { stock } : {}),
    });
  }
  return {
    items,
    subtotalThb,
    ...(subtotalThbSatang != null ? { subtotalThbSatang } : {}),
  };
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

function recordsFromCatalogPart(part: ToolPartView): ChatProduct[] {
  const output = part.output;
  const records: unknown[] = [];
  if (isRecord(output) && Array.isArray(output.products)) records.push(...output.products);
  if (isRecord(output) && output.product) records.push(output.product);
  return records.flatMap((record) => {
    const product = productFromUnknown(record);
    return product ? [product] : [];
  });
}

function appendUniqueProducts(target: ChatProduct[], incoming: readonly ChatProduct[]) {
  const indexById = new Map(target.map((p, index) => [p.id, index]));
  for (const product of incoming) {
    const existingIndex = indexById.get(product.id);
    if (existingIndex !== undefined) {
      target[existingIndex] = mergeChatProduct(target[existingIndex]!, product);
      continue;
    }
    indexById.set(product.id, target.length);
    target.push(product);
  }
}

export function productsFromTools(parts: readonly ToolPartView[]): ChatProduct[] {
  const products: ChatProduct[] = [];
  for (const part of parts) {
    if (part.state === "streaming") continue;
    if (!part.name.startsWith("catalog-")) continue;
    appendUniqueProducts(products, recordsFromCatalogPart(part));
  }
  return products;
}

const COMPARE_INTENT_PATTERN = /\b(compare|vs\.?|versus|difference|differences|between)\b|เทียบ|เปรียบเทียบ|ต่างกัน|ข้อต่าง/iu;

export function productPresentationFromTools(
  parts: readonly ToolPartView[],
  userPrompt?: string,
): ProductPresentation {
  const completedCatalog = parts.filter(
    (part) => part.state !== "streaming" && part.name.startsWith("catalog-"),
  );
  if (completedCatalog.length === 0) return { mode: "none", products: [] };

  const allProducts = productsFromTools(completedCatalog);
  const byId = new Map(allProducts.map((product) => [product.id, product]));

  const compareProducts: ChatProduct[] = [];
  for (const part of completedCatalog) {
    if (part.name !== "catalog-compare") continue;
    if (isRecord(part.output) && part.output.ok === false) continue;
    appendUniqueProducts(compareProducts, recordsFromCatalogPart(part));
  }

  if (compareProducts.length >= 2) {
    return {
      mode: "compare",
      products: compareProducts.map((product) => byId.get(product.id) ?? product),
    };
  }

  if (allProducts.length === 0) return { mode: "none", products: [] };
  if (allProducts.length === 1) return { mode: "single", products: allProducts };

  const distinctLookupCalls = completedCatalog.filter(
    (part) => (part.name === "catalog-get" || part.name === "catalog-search") && recordsFromCatalogPart(part).length > 0,
  ).length;

  const hasCompareIntent = Boolean(userPrompt && COMPARE_INTENT_PATTERN.test(userPrompt));
  if (allProducts.length <= 4 && (distinctLookupCalls >= 2 || hasCompareIntent)) {
    return { mode: "compare", products: allProducts };
  }

  return { mode: "shortlist", products: allProducts };
}

export function isCartRefreshCall(call: Pick<CallObservation, "name" | "state" | "output" | "error">): boolean {
  if (call.state !== "completed" || call.error) return false;
  if (["cart-add", "cart-get", "cart-set", "cart-clear"].includes(call.name)) {
    return cartFromUnknown(call.output) !== null;
  }
  if (call.name !== "create-order" || !isRecord(call.output) || call.output.ok === false || call.output.error != null) {
    return false;
  }
  const order = orderFromUnknown(call.output);
  return order?.status === "new" && Boolean(order.totalThb && order.paymentUrl);
}

export function cartsFromTools(parts: readonly ToolPartView[]): ChatCartSummary[] {
  const carts: ChatCartSummary[] = [];
  for (const part of parts) {
    if ((part.state !== "completed" && part.state !== "complete") || !part.name.startsWith("cart-")) continue;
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
