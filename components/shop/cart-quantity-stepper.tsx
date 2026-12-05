"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useState, useTransition, type ReactNode } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { updateCartItemAction } from "@/app/cart/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";

const CartQuantityUpdatesContext = createContext<{
  pendingCount: number;
  setPendingCount: React.Dispatch<React.SetStateAction<number>>;
} | null>(null);

export function CartQuantityUpdates({ children }: { children: ReactNode }) {
  const [pendingCount, setPendingCount] = useState(0);
  return (
    <CartQuantityUpdatesContext value={{ pendingCount, setPendingCount }}>
      {children}
    </CartQuantityUpdatesContext>
  );
}

export function CartOrderSubmitButton({ locale }: { locale: Locale }) {
  const updates = useContext(CartQuantityUpdatesContext);

  return (
    <Button
      className="mt-1 w-full"
      disabled={Boolean(updates?.pendingCount)}
      size="store"
      type="submit"
      variant="store"
    >
      {tr(locale, "ยืนยันสร้างออเดอร์ทดลอง", "Place demo order")}
    </Button>
  );
}

export function CartQuantityStepper({
  productId,
  productName,
  initialQuantity,
  maxStock,
  locale,
}: {
  productId: string;
  productName: string;
  initialQuantity: number;
  maxStock: number;
  locale: Locale;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, startTransition] = useTransition();
  const maxQty = Math.max(1, maxStock);
  const edited = draft !== null && /^\d+$/.test(draft)
    ? Math.min(maxQty, Math.max(1, Number(draft)))
    : null;
  const quantity = edited ?? initialQuantity;
  const queued = edited !== null && edited !== initialQuantity && maxStock > 0;

  const setPendingCount = useContext(CartQuantityUpdatesContext)?.setPendingCount;
  const hasPendingChange = queued || saving;

  useLayoutEffect(() => {
    if (!hasPendingChange || !setPendingCount) return;
    setPendingCount((count) => count + 1);
    return () => setPendingCount((count) => count - 1);
  }, [hasPendingChange, setPendingCount]);

  useEffect(() => {
    if (!queued || saving) return;
    const timer = window.setTimeout(() => {
      const data = new FormData();
      data.set("productId", productId);
      data.set("quantity", String(quantity));
      setSubmitted(quantity);
      setDraft(null);
      setFailed(false);
      startTransition(async () => {
        try {
          await updateCartItemAction(data);
        } catch {
          setFailed(true);
        }
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [productId, quantity, queued, saving]);

  const feedback = hasPendingChange
    ? tr(locale, "กำลังบันทึก…", "Saving…")
    : submitted === null
      ? ""
      : !failed && submitted === initialQuantity
        ? tr(locale, "บันทึกแล้ว", "Saved")
        : tr(locale, "บันทึกไม่สำเร็จ", "Could not save");

  return (
    <div className="border-t border-ink/10 pt-3">
      <div className="flex items-center justify-between gap-2">
        <div
          aria-label={tr(locale, `จำนวนของ ${productName}`, `Quantity of ${productName}`)}
          className="inline-flex items-center border border-ink bg-paper"
          role="group"
        >
          <Button
            aria-label={tr(locale, `ลดจำนวน ${productName}`, `Decrease quantity of ${productName}`)}
            className="size-11 border-0 border-r border-ink px-0"
            disabled={saving || maxStock < 1 || quantity <= 1}
            onClick={() => setDraft(String(quantity - 1))}
            size="none"
            type="button"
            variant="store-outline"
          >
            <Minus aria-hidden className="size-4" />
          </Button>
          <Input
            aria-describedby={`stock-${productId}`}
            aria-label={tr(locale, `จำนวนของ ${productName}`, `Quantity of ${productName}`)}
            className="h-11 w-12 rounded-none border-0 bg-paper px-1 text-center font-mono text-base font-semibold text-ink tabular-nums dark:bg-paper"
            disabled={maxStock < 1}
            inputMode="numeric"
            name="quantity"
            onBlur={() => setDraft(queued ? String(quantity) : null)}
            onChange={(event) => setDraft(event.target.value)}
            readOnly={saving}
            type="text"
            value={draft ?? String((saving ? submitted : null) ?? initialQuantity)}
          />
          <Button
            aria-label={tr(locale, `เพิ่มจำนวน ${productName}`, `Increase quantity of ${productName}`)}
            className="size-11 border-0 border-l border-ink px-0"
            disabled={saving || maxStock < 1 || quantity >= maxQty}
            onClick={() => setDraft(String(Math.min(maxQty, quantity + 1)))}
            size="none"
            type="button"
            variant="store-outline"
          >
            <Plus aria-hidden className="size-4" />
          </Button>
        </div>

        <form action={updateCartItemAction} onSubmit={() => setDraft(null)}>
          <input name="productId" type="hidden" value={productId} />
          <input name="quantity" type="hidden" value="0" />
          <Button
            aria-label={tr(locale, `ลบ ${productName} ออกจากตะกร้า`, `Remove ${productName} from cart`)}
            className="px-3"
            disabled={saving}
            size="store"
            type="submit"
            variant="store-outline"
          >
            <Trash2 aria-hidden className="size-4" />
            {tr(locale, "ลบ", "Remove")}
          </Button>
        </form>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-sm text-graphite">
        <span id={`stock-${productId}`}>{tr(locale, `เลือกได้สูงสุด ${maxStock} ชิ้น`, `Up to ${maxStock} available`)}</span>
        <span aria-live="polite" className="font-medium">{feedback}</span>
      </div>
    </div>
  );
}
