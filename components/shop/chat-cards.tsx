"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { ProductMedia } from "@/components/shop/product-media";
import { addProductToCart } from "@/app/shop/actions";
import { asCatalogCategory, categoryCopy } from "@/lib/catalog/category-copy";
import { cartErrorCopy } from "@/lib/storefront/error-copy";
import { orderReference } from "@/lib/storefront/order-reference";
import { cn } from "@/lib/class-names";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";
import type { ChatCartSummary, ChatOrderSummary, ChatProduct } from "@/lib/chat/tool-cards";

function payHref(url: string) {
  try {
    const parsed = new URL(url, "http://127.0.0.1:3000");
    if (parsed.pathname.startsWith("/pay")) return `${parsed.pathname}${parsed.search}`;
  } catch {
    /* keep the original URL */
  }
  return url;
}

function orderStatusLabel(status: string, locale: Locale) {
  if (status === "fulfilled") return tr(locale, "ชำระแล้วและจัดส่งแล้ว (ทดลอง)", "Paid and shipped (demo)");
  if (status === "paid") return tr(locale, "ชำระแล้ว", "Paid");
  if (status === "cancelled") return tr(locale, "ยกเลิกแล้ว", "Cancelled");
  return tr(locale, "รอชำระเงิน", "Awaiting payment");
}

export function ChatProductCard({ product, locale }: { product: ChatProduct; locale: Locale }) {
  const router = useRouter();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const inStock = product.stock > 0;
  const category = asCatalogCategory(product.category);

  return (
    <article className="border border-ink/20 bg-chalk">
      <div className="grid grid-cols-[5rem_1fr] gap-3 p-3 sm:grid-cols-[6rem_1fr] sm:gap-4 sm:p-4">
        <div className="relative aspect-square overflow-hidden border border-ink/15">
          <ProductMedia
            alt=""
            category={category}
            className="h-full w-full"
            locale={locale}
            productId={product.id}
            sizes="96px"
            sku={product.sku}
            variant="compact"
          />
        </div>
        <div className="min-w-0">
          <p className="store-label text-graphite">
            {tr(locale, categoryCopy[category].nameTh, categoryCopy[category].nameEn)}
            {product.sku ? <span className="ml-2 font-mono text-xs text-soot">{product.sku}</span> : null}
          </p>
          <h3 className="font-display mt-0.5 text-base leading-snug font-bold text-ink">{tr(locale, product.nameTh, product.nameEn)}</h3>
          {locale === "th" ? <p className="text-sm text-graphite">{product.nameEn}</p> : null}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="font-mono text-lg font-bold text-ink tabular-nums">{product.priceThb}</p>
            <p className={cn("text-sm font-medium", inStock ? "text-success" : "text-destructive")}>
              {inStock
                ? tr(locale, `มีสินค้า ${product.stock} ชิ้น`, `${product.stock} in stock`)
                : tr(locale, "หมดสต็อก", "Out of stock")}
            </p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-ink/15 bg-paper px-3 py-3 sm:px-4">
        <Button
          disabled={!inStock || pending}
          onClick={async () => {
            setPending(true);
            setStatus(null);
            const result = await addProductToCart(product.id, 1);
            setPending(false);
            setStatus(
              result.ok
                ? { ok: true, text: tr(locale, "ใส่ตะกร้าแล้ว", "Added to cart") }
                : { ok: false, text: cartErrorCopy(result.code, locale) },
            );
            if (result.ok) {
              window.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: result.count } }));
              router.refresh();
            }
          }}
          size="store"
          type="button"
          variant="store"
        >
          {pending
            ? tr(locale, "กำลังใส่ตะกร้า...", "Adding to cart...")
            : inStock
              ? tr(locale, "เพิ่มลงตะกร้า", "Add to cart")
              : tr(locale, "หมดสต็อก", "Out of stock")}
        </Button>
        <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={localePath(locale, `/shop/${product.id}`)}>
          {tr(locale, "ดูสินค้า", "View product")}
        </Link>
        <div aria-live="polite" className="w-full" role="status">
          {status ? (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className={cn("text-sm font-medium", status.ok ? "text-success" : "text-destructive")}>
                {status.text}
              </p>
              {status.ok ? (
                <Link
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
                  href={localePath(locale, "/cart")}
                >
                  {tr(locale, "ไปที่ตะกร้า", "Go to cart")}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ChatCartCard({ cart, locale }: { cart: ChatCartSummary; locale: Locale }) {
  return (
    <article className="border border-ink/25 bg-chalk">
      <div className="flex items-center justify-between border-b border-dashed border-ink/25 bg-paper px-4 py-2.5">
        <p className="font-display text-base font-bold text-ink">{tr(locale, "ตะกร้าสินค้า", "Your cart")}</p>
        <span className="text-sm text-soot">
          {tr(locale, `${cart.items.length} รายการ`, `${cart.items.length} ${cart.items.length === 1 ? "line" : "lines"}`)}
        </span>
      </div>
      <div className="p-4">
        <ul className="space-y-2">
          {cart.items.map((item) => (
            <li className="flex items-baseline justify-between gap-3 text-sm" key={`${item.productId}-${item.nameEn}`}>
              <span className="text-ink">
                <span className="font-mono font-semibold tabular-nums">{item.quantity} ×</span> {tr(locale, item.nameTh, item.nameEn)}
                {locale === "th" ? <span className="block text-graphite">{item.nameEn}</span> : null}
              </span>
              <span className="shrink-0 font-mono font-semibold text-ink tabular-nums">{item.lineTotalThb}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/25 pt-3">
          <span className="store-label text-soot">{tr(locale, "ยอดรวม", "Total")}</span>
          <span className="font-mono text-lg font-bold text-ink tabular-nums">{cart.subtotalThb}</span>
        </div>
        <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "mt-3 inline-flex")} href={localePath(locale, "/cart")}>
          {tr(locale, "ไปที่ตะกร้า", "Go to cart")}
        </Link>
      </div>
    </article>
  );
}

export function ChatOrderCard({ order, locale }: { order: ChatOrderSummary; locale: Locale }) {
  const paid = order.status === "paid" || order.status === "fulfilled";
  return (
    <article className="border border-ink/25 bg-chalk">
      <DemoStamp
        label={tr(locale, "ไม่มีการตัดเงินจริง", "No real charge")}
        tone={paid ? "paid" : "demo"}
      />
      <div className="space-y-2 p-4">
        <p className="font-display text-xl font-bold text-ink">{orderStatusLabel(order.status, locale)}</p>
        <p className="text-sm text-soot">{tr(locale, "เลขอ้างอิง", "Reference")} <span className="font-mono">{orderReference(order.orderId)}</span></p>
        {order.totalThb ? <p className="font-mono text-lg font-bold text-ink tabular-nums">{order.totalThb}</p> : null}
        {paid && order.paidAtLocal ? (
          <p className="text-sm text-soot">{tr(locale, "เวลาที่ชำระ:", "Paid on:")} {order.paidAtLocal}</p>
        ) : order.status === "cancelled" ? <p className="text-sm text-soot">{tr(locale, "ออเดอร์นี้ยกเลิกแล้ว ไม่ต้องชำระเงิน", "This order was cancelled. There is nothing to pay.")}</p> : (
          <p className="text-sm text-soot">
            {tr(
              locale,
              "ลิงก์นี้นำไปหน้าชำระเงินแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง",
              "This link opens the demo payment page. No card numbers, no real charge.",
            )}
          </p>
        )}
        {order.paymentUrl && order.status === "new" ? (
          <Link
            className={cn(buttonVariants({ variant: "store-accent", size: "store" }), "mt-2 inline-flex")}
            href={localePath(locale, payHref(order.paymentUrl))}
          >
            {tr(locale, "เปิดหน้าชำระเงิน (ทดลอง)", "Open the payment page (demo)")}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
