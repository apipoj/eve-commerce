import { and, eq, inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { products } from "../db/schema/catalog.ts";
import { cartItems, orderItems, orders, type OrderStatus } from "../db/schema/commerce.ts";
import { paymentLinkUrl, signPaymentLink, verifyPaymentLink } from "./payment-link.ts";

export type CheckoutErrorCode =
  | "EMPTY_CART"
  | "INVALID_QUANTITY"
  | "NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "INVALID_ADDRESS"
  | "INVALID_LINK"
  | "EXPIRED_LINK"
  | "ORDER_NOT_PAYABLE";

export type CheckoutResult<T> = { ok: true; value: T } | { ok: false; code: CheckoutErrorCode; message: string };

export type CheckoutOptions = {
  now?: Date;
  origin: string;
  paymentLinkSecret: string;
  ttlSeconds?: number;
};

export type CheckoutDatabase = NodePgDatabase<Record<string, unknown>>;

export function createCheckout<TSchema extends Record<string, unknown>>(db: NodePgDatabase<TSchema>, options: CheckoutOptions) {
  const secret = options.paymentLinkSecret;
  const origin = options.origin;
  const ttlSeconds = options.ttlSeconds;
  const currentNow = () => options.now ?? new Date();

  async function getCart(shopperId: string) {
    const rows = await db
      .select({
        productId: cartItems.productId,
        quantity: cartItems.quantity,
        sku: products.sku,
        nameTh: products.nameTh,
        nameEn: products.nameEn,
        priceThbSatang: products.priceThbSatang,
        stock: products.stock,
      })
      .from(cartItems)
      .innerJoin(products, eq(products.id, cartItems.productId))
      .where(eq(cartItems.shopperId, shopperId));
    const subtotalThbSatang = rows.reduce((sum, row) => sum + row.priceThbSatang * row.quantity, 0);
    return { items: rows, subtotalThbSatang };
  }

  async function addToCart(shopperId: string, productId: string, quantity = 1) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      return fail("INVALID_QUANTITY", "Quantity must be a positive integer.");
    }
    const product = await getProduct(productId);
    if (!product) return fail("NOT_FOUND", "That product is not in the catalog.");

    const existing = await db
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.shopperId, shopperId), eq(cartItems.productId, productId)))
      .limit(1);
    const nextQuantity = (existing[0]?.quantity ?? 0) + quantity;
    if (nextQuantity > product.stock) {
      return fail("INSUFFICIENT_STOCK", `Only ${product.stock} of ${product.nameEn} remain in stock.`);
    }
    if (existing[0]) {
      await db
        .update(cartItems)
        .set({ quantity: nextQuantity, updatedAt: currentNow() })
        .where(and(eq(cartItems.shopperId, shopperId), eq(cartItems.productId, productId)));
    } else {
      await db.insert(cartItems).values({
        productId,
        quantity: nextQuantity,
        shopperId,
        updatedAt: currentNow(),
      });
    }
    return ok(await getCart(shopperId));
  }

  async function setCartItem(shopperId: string, productId: string, quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 0) {
      return fail("INVALID_QUANTITY", "Quantity must be a non-negative integer.");
    }
    if (quantity === 0) {
      await db
        .delete(cartItems)
        .where(and(eq(cartItems.shopperId, shopperId), eq(cartItems.productId, productId)));
      return ok(await getCart(shopperId));
    }
    const product = await getProduct(productId);
    if (!product) return fail("NOT_FOUND", "That product is not in the catalog.");
    if (quantity > product.stock) {
      return fail("INSUFFICIENT_STOCK", `Only ${product.stock} of ${product.nameEn} remain in stock.`);
    }
    await db
      .insert(cartItems)
      .values({ productId, quantity, shopperId, updatedAt: currentNow() })
      .onConflictDoUpdate({
        target: [cartItems.shopperId, cartItems.productId],
        set: { quantity, updatedAt: currentNow() },
      });
    return ok(await getCart(shopperId));
  }

  async function clearCart(shopperId: string) {
    await db.delete(cartItems).where(eq(cartItems.shopperId, shopperId));
    return ok(await getCart(shopperId));
  }

  async function createOrder(shopperId: string, deliveryAddress: string) {
    const address = deliveryAddress.trim();
    if (address.length < 8) {
      return fail("INVALID_ADDRESS", "Please provide a delivery address.");
    }
    try {
      return await db.transaction(async (tx) => {
        const lines = await tx
          .select({
            productId: cartItems.productId,
            quantity: cartItems.quantity,
            sku: products.sku,
            nameTh: products.nameTh,
            nameEn: products.nameEn,
            priceThbSatang: products.priceThbSatang,
            stock: products.stock,
          })
          .from(cartItems)
          .innerJoin(products, eq(products.id, cartItems.productId))
          .where(eq(cartItems.shopperId, shopperId))
          .orderBy(cartItems.productId)
          // Claim the cart: a concurrent Place order on this cart waits here, then
          // finds the claimed rows deleted and gets EMPTY_CART (one cart, one order).
          .for("update", { of: cartItems });
        if (lines.length === 0) {
          return fail("EMPTY_CART", "The cart is empty.");
        }
        for (const line of lines) {
          const updated = await tx
            .update(products)
            .set({ stock: sql`${products.stock} - ${line.quantity}` })
            .where(and(eq(products.id, line.productId), sql`${products.stock} >= ${line.quantity}`))
            .returning({ id: products.id });
          if (updated.length === 0) {
            throw new StockError(line.productId, line.nameEn, line.stock);
          }
        }
        const totalThbSatang = lines.reduce(
          (sum, line) => sum + line.priceThbSatang * line.quantity,
          0,
        );
        const orderId = `ord_${crypto.randomUUID()}`;
        const now = currentNow();
        await tx.insert(orders).values({
          createdAt: now,
          deliveryAddress: address,
          id: orderId,
          shopperId,
          status: "new",
          totalThbSatang,
          updatedAt: now,
        });
        await tx.insert(orderItems).values(
          lines.map((line) => ({
            id: `oi_${crypto.randomUUID()}`,
            lineTotalThbSatang: line.priceThbSatang * line.quantity,
            nameEn: line.nameEn,
            nameTh: line.nameTh,
            orderId,
            productId: line.productId,
            quantity: line.quantity,
            sku: line.sku,
            unitPriceThbSatang: line.priceThbSatang,
          })),
        );
        // Delete exactly the claimed lines; a line added meanwhile stays in the cart.
        await tx.delete(cartItems).where(and(eq(cartItems.shopperId, shopperId), inArray(cartItems.productId, lines.map((line) => line.productId))));
        const token = signPaymentLink(orderId, secret, { now, ttlSeconds });
        return ok({
          orderId,
          paymentUrl: paymentLinkUrl(origin, token),
          status: "new" as const,
          totalThbSatang,
        });
      });
    } catch (error) {
      if (error instanceof StockError) {
        return fail("INSUFFICIENT_STOCK", `Only ${error.stock} of ${error.nameEn} remain in stock.`);
      }
      throw error;
    }
  }

  async function getOrder(shopperId: string, orderId: string) {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.shopperId, shopperId)))
      .limit(1);
    if (!order) return fail("NOT_FOUND", "Order not found.");
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
    return ok({ ...order, items });
  }

  async function listOrders(shopperId: string) {
    return db.select().from(orders).where(eq(orders.shopperId, shopperId)).orderBy(orders.createdAt);
  }

  async function getPaymentLink(shopperId: string, orderId: string) {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.shopperId, shopperId)))
      .limit(1);
    if (!order) return fail("NOT_FOUND", "Order not found.");
    if (order.status !== "new") {
      return fail("ORDER_NOT_PAYABLE", "A payment link is only available for unpaid orders.");
    }
    const token = signPaymentLink(orderId, secret, { now: currentNow(), ttlSeconds });
    return ok({ orderId, paymentUrl: paymentLinkUrl(origin, token), status: order.status });
  }

  async function readOrderByPaymentToken(token: string) {
    const verified = verifyPaymentLink(decodeToken(token), secret, { now: currentNow() });
    if (!verified.ok) {
      return fail(verified.reason === "expired" ? "EXPIRED_LINK" : "INVALID_LINK", paymentLinkMessage(verified.reason));
    }
    const [order] = await db.select().from(orders).where(eq(orders.id, verified.payload.orderId)).limit(1);
    if (!order) return fail("NOT_FOUND", "Order not found.");
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    return ok({ ...order, items, token: decodeToken(token) });
  }

  async function markOrderPaidByToken(token: string) {
    const verified = verifyPaymentLink(decodeToken(token), secret, { now: currentNow() });
    if (!verified.ok) {
      return fail(verified.reason === "expired" ? "EXPIRED_LINK" : "INVALID_LINK", paymentLinkMessage(verified.reason));
    }
    const now = currentNow();
    const updated = await db
      .update(orders)
      .set({ paidAt: now, status: "paid" satisfies OrderStatus, updatedAt: now })
      .where(and(eq(orders.id, verified.payload.orderId), eq(orders.status, "new")))
      .returning();
    if (updated.length === 0) {
      const [order] = await db.select().from(orders).where(eq(orders.id, verified.payload.orderId)).limit(1);
      if (!order) return fail("NOT_FOUND", "Order not found.");
      if (order.status === "paid" || order.status === "fulfilled") return ok(order);
      return fail("ORDER_NOT_PAYABLE", "This order can no longer be marked paid.");
    }
    return ok(updated[0]);
  }

  async function getProduct(productId: string) {
    const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
    return product;
  }

  return {
    addToCart,
    clearCart,
    createOrder,
    getCart,
    getOrder,
    getPaymentLink,
    listOrders,
    markOrderPaidByToken,
    readOrderByPaymentToken,
    setCartItem,
  };
}

class StockError extends Error {
  productId: string;
  nameEn: string;
  stock: number;

  constructor(productId: string, nameEn: string, stock: number) {
    super("Insufficient stock");
    this.name = "StockError";
    this.productId = productId;
    this.nameEn = nameEn;
    this.stock = stock;
  }
}

function ok<T>(value: T): CheckoutResult<T> {
  return { ok: true, value };
}

function fail(code: CheckoutErrorCode, message: string): CheckoutResult<never> {
  return { ok: false, code, message };
}

function decodeToken(token: string) {
  try {
    return decodeURIComponent(token);
  } catch {
    return token;
  }
}

function paymentLinkMessage(reason: "invalid" | "expired") {
  return reason === "expired"
    ? "This payment link has expired. Ask for a new link on the unpaid order."
    : "This payment link is not valid.";
}
