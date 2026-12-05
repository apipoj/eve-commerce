"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addProductToCart } from "@/app/shop/actions";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";


export function AddToCartButton({
  productId,
  locale,
  stock = 1,
  disabled = false,
}: {
  productId: string;
  locale: Locale;
  stock?: number;
  disabled?: boolean;
}) {
  const router = useRouter();
  const maxQty = Math.max(1, stock);
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="mt-6 border border-ink/25 bg-chalk p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {!disabled ? (
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <span className="store-label text-soot" id="pdp-qty-label">
              {tr(locale, "จำนวน", "Quantity")}
            </span>
            <div
              aria-labelledby="pdp-qty-label"
              className="inline-flex items-center border border-ink bg-paper"
              role="group"
            >
              <Button
                aria-label={tr(locale, "ลดจำนวน", "Decrease quantity")}
                className="size-11 px-0"
                disabled={pending || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                size="none"
                type="button"
                variant="store-outline"
              >
                <Minus aria-hidden className="size-4" />
              </Button>
              <span className="min-w-10 px-2 text-center font-mono text-base font-semibold text-ink tabular-nums">
                {quantity}
              </span>
              <Button
                aria-label={tr(locale, "เพิ่มจำนวน", "Increase quantity")}
                className="size-11 px-0"
                disabled={pending || quantity >= maxQty}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                size="none"
                type="button"
                variant="store-outline"
              >
                <Plus aria-hidden className="size-4" />
              </Button>
            </div>
          </div>
        ) : null}

        <Button
          className="w-full flex-1"
          disabled={disabled || pending}
          onClick={async () => {
            setPending(true);
            setStatus(null);
            const result = await addProductToCart(productId, quantity);
            setPending(false);
            if (result.ok) {
              setStatus({ ok: true, text: tr(locale, `ใส่ตะกร้าแล้ว (${quantity} ชิ้น)`, `Added to cart (${quantity})`) });
              window.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: result.count } }));
              router.refresh();
            } else {
              setStatus({ ok: false, text: result.message });
            }
          }}
          size="store"
          type="button"
          variant="store"
        >
          <ShoppingCart aria-hidden className="size-4" />
          <span>{pending
              ? tr(locale, "กำลังใส่ตะกร้า...", "Adding to cart...")
              : disabled
                ? tr(locale, "หมดสต็อก", "Out of stock")
                : tr(locale, "เพิ่มลงตะกร้า", "Add to cart")}</span>
        </Button>
      </div>

      <div aria-live="polite" className="min-h-0" role="status">
        {status ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3 text-sm">
            <p className={status.ok ? "inline-flex items-center gap-1.5 font-medium text-success" : "font-medium text-destructive"}>
              {status.ok ? <Check aria-hidden className="size-4 shrink-0" /> : null}
              <span>{status.text}</span>
            </p>
            {status.ok ? (
              <Link
                className="inline-flex min-h-11 items-center font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
                href={localePath(locale, "/cart")}
              >
                {tr(locale, "ดูตะกร้า", "View cart")}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
