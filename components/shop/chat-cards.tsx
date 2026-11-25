"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { ProductMedia } from "@/components/shop/product-media";
import { addProductToCart } from "@/app/shop/actions";
import { asCatalogCategory, categoryCopy } from "@/lib/catalog/category-copy";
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
  if (status === "paid") return "ชำระแล้ว";
  if (status === "cancelled") return "ยกเลิกแล้ว";
  return "ยังไม่ชำระ";
}

export function ChatProductCard({ product }: { product: ChatProduct }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const inStock = product.stock > 0;
  const category = asCatalogCategory(product.category);

  return (
    <article className="border border-rule bg-paper">
      <div className="grid grid-cols-[5.5rem_1fr] gap-3 p-3 sm:grid-cols-[6.5rem_1fr] sm:gap-4 sm:p-4">
        <div className="relative aspect-square overflow-hidden border border-rule">
          <ProductMedia
            alt={product.nameTh}
            category={category}
            className="h-full w-full"
            productId={product.id}
            sizes="112px"
            title={product.nameTh}
          />
        </div>
        <div className="min-w-0">
          <p className="label-mono text-graphite">
            {product.sku ? `${product.sku} · ` : ""}
            {categoryCopy[category].nameTh}
          </p>
          <h3 className="font-display mt-1 text-base leading-snug font-bold text-ink">{product.nameTh}</h3>
          <p className="text-sm text-graphite">{product.nameEn}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <p className="font-mono text-lg font-semibold text-ink">{product.priceThb}</p>
            <p className="label-mono text-graphite">{inStock ? `มีสินค้า · ${product.stock}` : "หมดสต็อก"}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-rule px-3 py-3 sm:px-4">
        <Button
          disabled={!inStock || pending}
          onClick={async () => {
            setPending(true);
            setMessage(null);
            const result = await addProductToCart(product.id, 1);
            setPending(false);
            setMessage(result.ok ? "ใส่ตะกร้าแล้ว" : result.message);
            if (result.ok) router.refresh();
          }}
          size="store"
          type="button"
          variant="store"
        >
          {pending ? "กำลังใส่ตะกร้า" : inStock ? "เพิ่มลงตะกร้า" : "หมดสต็อก"}
        </Button>
        <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={`/shop/${product.id}`}>
          ดูสินค้า
        </Link>
        {message ? <p className="w-full text-sm text-graphite">{message}</p> : null}
      </div>
    </article>
  );
}

export function ChatCartCard({ cart }: { cart: ChatCartSummary }) {
  return (
    <article className="border border-rule bg-paper p-4">
      <p className="label-mono text-hivis">ตะกร้า</p>
      <ul className="mt-3 space-y-2">
        {cart.items.map((item) => (
          <li className="flex items-baseline justify-between gap-3 text-sm" key={`${item.productId}-${item.nameEn}`}>
            <span className="text-ink">
              {item.quantity} × {item.nameTh}
              <span className="block text-graphite">{item.nameEn}</span>
            </span>
            <span className="shrink-0 font-mono text-ink">{item.lineTotalThb}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between border-t border-rule pt-3">
        <span className="label-mono text-graphite">ยอดรวม</span>
        <span className="font-mono text-lg font-semibold text-ink">{cart.subtotalThb}</span>
      </div>
      <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "mt-3 inline-flex")} href="/cart">
        ไปที่ตะกร้า
      </Link>
    </article>
  );
}

export function ChatOrderCard({ order }: { order: ChatOrderSummary }) {
  const paid = order.status === "paid";
  return (
    <article className="border border-rule bg-paper">
      <div className={cn("px-4 py-2", paid ? "bg-blueprint text-paper" : "bg-hivis/15")}>
        <p className={cn("label-mono", paid ? "text-paper" : "text-hivis")}>
          {paid ? "ชำระแล้ว · DEMO" : "DEMO · ยังไม่ชำระเงินจริง"}
        </p>
      </div>
      <div className="space-y-2 p-4">
        <p className="font-display text-xl font-bold text-ink">{orderStatusLabel(order.status)}</p>
        {order.totalThb ? <p className="font-mono text-lg font-semibold text-ink">{order.totalThb}</p> : null}
        {paid && order.paidAtLocal ? (
          <p className="text-sm text-graphite">
            เวลาที่ชำระ: {order.paidAtLocal}
          </p>
        ) : (
          <p className="text-sm text-graphite">ลิงก์นี้นำไปหน้าชำระเงินแบบทดลอง ไม่มีการตัดเงินจริง</p>
        )}
        {order.paymentUrl && !paid ? (
          <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-2 inline-flex")} href={payHref(order.paymentUrl)}>
            เปิดหน้าชำระเงิน (ทดลอง)
          </Link>
        ) : null}
      </div>
    </article>
  );
}
