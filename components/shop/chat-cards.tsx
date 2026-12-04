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

function orderStatusLabel(status: string) {
  if (status === "fulfilled") return "ชำระแล้วและจัดส่งแล้ว (ทดลอง)";
  if (status === "paid") return "ชำระแล้ว";
  if (status === "cancelled") return "ยกเลิกแล้ว";
  return "รอชำระเงิน";
}

export function ChatProductCard({ product }: { product: ChatProduct }) {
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
            productId={product.id}
            sizes="96px"
            sku={product.sku}
            variant="compact"
          />
        </div>
        <div className="min-w-0">
          <p className="store-label text-graphite">
            {categoryCopy[category].nameTh}
            {product.sku ? <span className="ml-2 font-mono text-xs text-soot">{product.sku}</span> : null}
          </p>
          <h3 className="font-display mt-0.5 text-base leading-snug font-bold text-ink">{product.nameTh}</h3>
          <p className="text-sm text-graphite">{product.nameEn}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="font-mono text-lg font-bold text-ink tabular-nums">{product.priceThb}</p>
            <p className={cn("text-sm font-medium", inStock ? "text-success" : "text-destructive")}>
              {inStock ? `มีสินค้า ${product.stock} ชิ้น` : "หมดสต็อก"}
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
            setStatus(result.ok ? { ok: true, text: "ใส่ตะกร้าแล้ว" } : { ok: false, text: cartErrorCopy(result.code) });
            if (result.ok) {
              window.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: result.count } }));
              router.refresh();
            }
          }}
          size="store"
          type="button"
          variant="store"
        >
          {pending ? "กำลังใส่ตะกร้า..." : inStock ? "เพิ่มลงตะกร้า" : "หมดสต็อก"}
        </Button>
        <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={`/shop/${product.id}`}>
          ดูสินค้า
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
                  href="/cart"
                >
                  ไปที่ตะกร้า
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ChatCartCard({ cart }: { cart: ChatCartSummary }) {
  return (
    <article className="border border-ink/25 bg-chalk">
      <div className="flex items-center justify-between border-b border-dashed border-ink/25 bg-paper px-4 py-2.5">
        <p className="font-display text-base font-bold text-ink">ตะกร้าสินค้า</p>
        <span className="text-sm text-soot">{cart.items.length} รายการ</span>
      </div>
      <div className="p-4">
        <ul className="space-y-2">
          {cart.items.map((item) => (
            <li className="flex items-baseline justify-between gap-3 text-sm" key={`${item.productId}-${item.nameEn}`}>
              <span className="text-ink">
                <span className="font-mono font-semibold tabular-nums">{item.quantity} ×</span> {item.nameTh}
                <span className="block text-graphite">{item.nameEn}</span>
              </span>
              <span className="shrink-0 font-mono font-semibold text-ink tabular-nums">{item.lineTotalThb}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/25 pt-3">
          <span className="store-label text-soot">ยอดรวม</span>
          <span className="font-mono text-lg font-bold text-ink tabular-nums">{cart.subtotalThb}</span>
        </div>
        <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "mt-3 inline-flex")} href="/cart">
          ไปที่ตะกร้า
        </Link>
      </div>
    </article>
  );
}

export function ChatOrderCard({ order }: { order: ChatOrderSummary }) {
  const paid = order.status === "paid" || order.status === "fulfilled";
  return (
    <article className="border border-ink/25 bg-chalk">
      <DemoStamp
        label="ไม่มีการตัดเงินจริง"
        tone={paid ? "paid" : "demo"}
      />
      <div className="space-y-2 p-4">
        <p className="font-display text-xl font-bold text-ink">{orderStatusLabel(order.status)}</p>
        <p className="text-sm text-soot">เลขอ้างอิง <span className="font-mono">{orderReference(order.orderId)}</span></p>
        {order.totalThb ? <p className="font-mono text-lg font-bold text-ink tabular-nums">{order.totalThb}</p> : null}
        {paid && order.paidAtLocal ? (
          <p className="text-sm text-soot">เวลาที่ชำระ: {order.paidAtLocal}</p>
        ) : order.status === "cancelled" ? <p className="text-sm text-soot">ออเดอร์นี้ยกเลิกแล้ว ไม่ต้องชำระเงิน</p> : (
          <p className="text-sm text-soot">ลิงก์นี้นำไปหน้าชำระเงินแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง</p>
        )}
        {order.paymentUrl && order.status === "new" ? (
          <Link
            className={cn(buttonVariants({ variant: "store-accent", size: "store" }), "mt-2 inline-flex")}
            href={payHref(order.paymentUrl)}
          >
            เปิดหน้าชำระเงิน (ทดลอง)
          </Link>
        ) : null}
      </div>
    </article>
  );
}
