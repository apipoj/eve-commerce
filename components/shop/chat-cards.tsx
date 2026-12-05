"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, ShoppingCart } from "lucide-react";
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

function formatBahtSatang(satang: number) {
  return new Intl.NumberFormat("th-TH", {
    currency: "THB",
    style: "currency",
  }).format(satang / 100);
}

function toCartSummary(
  value: {
    items: {
      productId: string;
      sku?: string;
      nameTh: string;
      nameEn: string;
      quantity: number;
      priceThbSatang: number;
      stock?: number;
    }[];
    subtotalThbSatang: number;
  },
): ChatCartSummary {
  return {
    items: value.items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      nameTh: item.nameTh,
      nameEn: item.nameEn,
      quantity: item.quantity,
      unitPriceThb: formatBahtSatang(item.priceThbSatang),
      lineTotalThb: formatBahtSatang(item.priceThbSatang * item.quantity),
      stock: item.stock,
    })),
    subtotalThb: formatBahtSatang(value.subtotalThbSatang),
    subtotalThbSatang: value.subtotalThbSatang,
  };
}

function cartUnits(cart?: ChatCartSummary | null) {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

function cartQuantityFor(cart: ChatCartSummary | null | undefined, productId: string) {
  if (!cart) return 0;
  return cart.items.find((item) => item.productId === productId)?.quantity ?? 0;
}

function priceSpreadLabel(products: readonly ChatProduct[], locale: Locale) {
  const prices = products
    .map((product) => product.priceThbSatang)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (prices.length < 2) return null;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return formatBahtSatang(min);
  const diff = formatBahtSatang(max - min);
  return tr(locale, `${formatBahtSatang(min)} ถึง ${formatBahtSatang(max)} (ต่างกัน ${diff})`, `${formatBahtSatang(min)} to ${formatBahtSatang(max)} (${diff} apart)`);
}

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

function staggerDelay(index: number) {
  if (index <= 0) return "0ms";
  if (index === 1) return "45ms";
  if (index === 2) return "80ms";
  return "110ms";
}

export function ChatProductCard({
  product,
  locale,
  cart,
  onCartChange,
}: {
  product: ChatProduct;
  locale: Locale;
  cart?: ChatCartSummary | null;
  onCartChange?: (cart: ChatCartSummary, count: number) => void;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const inStock = product.stock > 0;
  const category = asCatalogCategory(product.category);
  const inCartQty = cartQuantityFor(cart, product.id);
  const description = tr(locale, product.descriptionTh ?? "", product.descriptionEn ?? "");

  return (
    <article className="chat-card-enter border border-ink/20 bg-chalk">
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
          {description ? <p className="mt-1.5 text-sm leading-relaxed text-soot">{description}</p> : null}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="font-mono text-lg font-bold text-ink tabular-nums">{product.priceThb}</p>
            <p className={cn("text-sm font-medium", inStock ? "text-success" : "text-destructive")}>
              {inStock
                ? tr(locale, `มีสินค้า ${product.stock} ชิ้น`, `${product.stock} in stock`)
                : tr(locale, "หมดสต็อก", "Out of stock")}
            </p>
            {inCartQty > 0 ? (
              <span className="border border-blueprint/50 bg-paper px-2 py-0.5 text-sm font-medium text-blueprint">
                {tr(locale, `ในตะกร้า ${inCartQty} ชิ้น`, `${inCartQty} in cart`)}
              </span>
            ) : null}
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
              if (result.value && onCartChange) {
                onCartChange(toCartSummary(result.value), result.count);
              }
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

export function ChatComparisonCard({
  products,
  locale,
  cart,
  onCartChange,
}: {
  products: readonly ChatProduct[];
  locale: Locale;
  cart?: ChatCartSummary | null;
  onCartChange?: (cart: ChatCartSummary, count: number) => void;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>(
    () => products.find((item) => item.stock > 0)?.id ?? products[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const selected = products.find((item) => item.id === selectedId) ?? products[0];
  if (!selected) return null;

  const prices = products
    .map((item) => item.priceThbSatang)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  const lowestPrice = prices.length >= 2 ? Math.min(...prices) : null;
  const highestPrice = prices.length >= 2 ? Math.max(...prices) : null;
  const hasPriceDifference = lowestPrice !== null && highestPrice !== null && lowestPrice < highestPrice;
  const spread = priceSpreadLabel(products, locale);

  const selectedInStock = selected.stock > 0;
  const selectedInCart = cartQuantityFor(cart, selected.id);
  const remainingAddable = Math.max(0, selected.stock - selectedInCart);
  const maxAddQty = Math.max(1, remainingAddable || selected.stock);
  const effectiveQty = Math.min(quantity, maxAddQty);
  const totalCartUnits = cartUnits(cart);

  function selectProduct(id: string) {
    setSelectedId(id);
    setQuantity(1);
    setStatus(null);
  }

  async function handleAddSelected() {
    if (!selected || !selectedInStock || pending) return;
    setPending(true);
    setStatus(null);
    const result = await addProductToCart(selected.id, effectiveQty);
    setPending(false);
    if (result.ok) {
      const nextCart = toCartSummary(result.value);
      onCartChange?.(nextCart, result.count);
      setStatus({
        ok: true,
        text: tr(
          locale,
          `เพิ่ม${selected.nameTh} ${effectiveQty} ชิ้นลงตะกร้าแล้ว`,
          `Added ${effectiveQty} × ${selected.nameEn} to cart`,
        ),
      });
      setQuantity(1);
      window.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: result.count } }));
      router.refresh();
      requestAnimationFrame(() => statusRef.current?.scrollIntoView({ block: "nearest" }));
    } else {
      setStatus({ ok: false, text: cartErrorCopy(result.code, locale) });
      requestAnimationFrame(() => statusRef.current?.scrollIntoView({ block: "nearest" }));
    }
  }

  return (
    <section
      aria-label={tr(locale, `เปรียบเทียบสินค้า ${products.length} รายการ`, `Compare ${products.length} products`)}
      className="chat-card-enter border border-ink/25 bg-chalk"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/25 bg-paper px-3 py-2.5 sm:px-4">
        <p className="font-display text-base font-bold text-ink">
          {tr(locale, `เปรียบเทียบตัวเลือก (${products.length} รายการ)`, `Compare options (${products.length})`)}
        </p>
        {spread ? (
          <p className="font-mono text-xs font-medium text-soot tabular-nums">{spread}</p>
        ) : null}
      </div>

      <div
        aria-label={tr(locale, "ตัวเลือกสินค้าที่เปรียบเทียบ", "Compared product options")}
        className="grid grid-cols-1 divide-y divide-ink/15 sm:grid-cols-2 sm:divide-x sm:divide-y-0"
        role="radiogroup"
      >
        {products.map((product, index) => {
          const isSelected = product.id === selected.id;
          const inStock = product.stock > 0;
          const category = asCatalogCategory(product.category);
          const inCartQty = cartQuantityFor(cart, product.id);
          const description = tr(locale, product.descriptionTh ?? "", product.descriptionEn ?? "");
          const isLowest = hasPriceDifference && product.priceThbSatang === lowestPrice;

          return (
            <article
              className={cn(
                "chat-card-enter chat-choice-tile flex min-w-0 flex-col justify-between p-3",
                isSelected ? "border-t-2 border-t-blueprint bg-paper/70" : "bg-chalk",
              )}
              key={product.id}
              style={{ "--enter-delay": staggerDelay(index) } as React.CSSProperties}
            >
              <div className="min-w-0">
                <div className="grid grid-cols-[4rem_1fr] gap-2.5 sm:grid-cols-[4.5rem_1fr] sm:gap-3">
                  <div className="relative aspect-square overflow-hidden border border-ink/15 bg-paper">
                    <ProductMedia
                      alt=""
                      category={category}
                      className="h-full w-full"
                      locale={locale}
                      productId={product.id}
                      sizes="72px"
                      sku={product.sku}
                      variant="compact"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="store-label text-graphite">
                      {tr(locale, categoryCopy[category].nameTh, categoryCopy[category].nameEn)}
                      {product.sku ? <span className="ml-1.5 font-mono text-xs text-soot">{product.sku}</span> : null}
                    </p>
                    <h3 className="font-display mt-0.5 text-base leading-snug font-bold text-ink">
                      {tr(locale, product.nameTh, product.nameEn)}
                    </h3>
                    {locale === "th" ? (
                      <p className="text-sm text-graphite" lang="en">
                        {product.nameEn}
                      </p>
                    ) : null}
                  </div>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 border-y border-dashed border-ink/20 py-2">
                  <div>
                    <dt className="store-label text-graphite">{tr(locale, "ราคา", "Price")}</dt>
                    <dd className="font-mono text-lg font-bold text-ink tabular-nums">{product.priceThb}</dd>
                    {isLowest ? (
                      <dd className="text-sm font-medium text-success">
                        {tr(locale, "ราคาประหยัดกว่า", "Lower price")}
                      </dd>
                    ) : null}
                  </div>
                  <div>
                    <dt className="store-label text-graphite">{tr(locale, "คงเหลือ", "Stock")}</dt>
                    <dd className={cn("text-sm font-semibold", inStock ? "text-success" : "text-destructive")}>
                      {inStock
                        ? tr(locale, `${product.stock} ชิ้น`, `${product.stock} in stock`)
                        : tr(locale, "หมดสต็อก", "Out of stock")}
                    </dd>
                    {inCartQty > 0 ? (
                      <dd className="mt-0.5 text-sm font-medium text-blueprint">
                        {tr(locale, `ในตะกร้า ${inCartQty} ชิ้น`, `${inCartQty} in cart`)}
                      </dd>
                    ) : null}
                  </div>
                </dl>

                {description ? (
                  <p className="mt-2.5 text-sm leading-relaxed text-soot">{description}</p>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                <Button
                  aria-checked={isSelected}
                  className={cn(
                    "min-h-11 px-3",
                    isSelected && "border-blueprint bg-blueprint text-paper hover:border-ink hover:bg-ink hover:text-paper",
                  )}
                  onClick={() => selectProduct(product.id)}
                  role="radio"
                  size="store"
                  type="button"
                  variant={isSelected ? "store" : "store-outline"}
                >
                  {isSelected ? <Check aria-hidden className="size-4" /> : null}
                  <span>{isSelected ? tr(locale, "กำลังเลือก", "Selected") : tr(locale, "เลือกชิ้นนี้", "Select")}</span>
                </Button>
                <Link
                  className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4 hover:text-hivis-ink"
                  href={localePath(locale, `/shop/${product.id}`)}
                >
                  {tr(locale, "ดูสินค้า", "View product")}
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className="border-t border-ink/20 bg-paper px-3 py-3 sm:px-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-ink">
            {tr(locale, "ตัวเลือกที่เลือก:", "Chosen option:")}{" "}
            <span className="font-display font-bold">{tr(locale, selected.nameTh, selected.nameEn)}</span>
          </p>
          <p className="font-mono text-base font-bold text-ink tabular-nums">{selected.priceThb}</p>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {selectedInStock ? (
            <div
              aria-label={tr(locale, "จำนวนที่จะใส่ตะกร้า", "Quantity to add")}
              className="inline-flex items-center border border-ink bg-chalk"
              role="group"
            >
              <Button
                aria-label={tr(locale, "ลดจำนวน", "Decrease quantity")}
                className="size-11 border-0 border-r border-ink px-0"
                disabled={pending || effectiveQty <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                size="none"
                type="button"
                variant="store-outline"
              >
                <Minus aria-hidden className="size-4" />
              </Button>
              <span className="min-w-10 px-2 text-center font-mono text-base font-semibold text-ink tabular-nums">
                {effectiveQty}
              </span>
              <Button
                aria-label={tr(locale, "เพิ่มจำนวน", "Increase quantity")}
                className="size-11 border-0 border-l border-ink px-0"
                disabled={pending || effectiveQty >= maxAddQty}
                onClick={() => setQuantity((q) => Math.min(maxAddQty, q + 1))}
                size="none"
                type="button"
                variant="store-outline"
              >
                <Plus aria-hidden className="size-4" />
              </Button>
            </div>
          ) : null}

          <Button
            className="flex-1 sm:flex-initial"
            disabled={!selectedInStock || pending || (selectedInStock && remainingAddable === 0 && selectedInCart > 0)}
            onClick={() => void handleAddSelected()}
            size="store"
            type="button"
            variant="store"
          >
            <ShoppingCart aria-hidden className="size-4" />
            <span>
              {pending
                ? tr(locale, "กำลังใส่ตะกร้า...", "Adding to cart...")
                : !selectedInStock
                  ? tr(locale, "หมดสต็อก", "Out of stock")
                  : remainingAddable === 0 && selectedInCart > 0
                    ? tr(locale, "ครบจำนวนในสต็อกแล้ว", "Max stock in cart")
                    : tr(locale, "เพิ่มลงตะกร้า", "Add to cart")}
            </span>
          </Button>
        </div>

        <div aria-live="polite" className="min-h-0" ref={statusRef} role="status">
          {status || totalCartUnits > 0 ? (
            <div className="chat-dock-enter mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink/25 pt-2.5">
              <div className="min-w-0 text-sm">
                {status ? (
                  <p className={cn("font-medium", status.ok ? "text-success" : "text-destructive")}>
                    {status.text}
                  </p>
                ) : null}
                {totalCartUnits > 0 && cart ? (
                  <p className="text-soot">
                    {tr(locale, `ในตะกร้าทั้งหมด ${totalCartUnits} ชิ้น`, `${totalCartUnits} ${totalCartUnits === 1 ? "item" : "items"} in cart`)}{" "}
                    <span className="font-mono font-bold text-ink tabular-nums">{cart.subtotalThb}</span>
                  </p>
                ) : null}
              </div>
              {totalCartUnits > 0 ? (
                <Link
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
                  href={localePath(locale, "/cart")}
                >
                  {tr(locale, "ไปที่ตะกร้า", "View cart")}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function ChatShortlistCard({
  products,
  locale,
  cart,
  onCartChange,
}: {
  products: readonly ChatProduct[];
  locale: Locale;
  cart?: ChatCartSummary | null;
  onCartChange?: (cart: ChatCartSummary, count: number) => void;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ productId: string; ok: boolean; text: string } | null>(null);

  const visible = expanded ? products : products.slice(0, 4);
  const hiddenCount = products.length - visible.length;
  const totalCartUnits = cartUnits(cart);

  async function addItem(product: ChatProduct) {
    if (product.stock <= 0 || pendingId) return;
    setPendingId(product.id);
    setFeedback(null);
    const result = await addProductToCart(product.id, 1);
    setPendingId(null);
    if (result.ok) {
      onCartChange?.(toCartSummary(result.value), result.count);
      setFeedback({
        productId: product.id,
        ok: true,
        text: tr(locale, "ใส่ตะกร้าแล้ว", "Added to cart"),
      });
      window.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: result.count } }));
      router.refresh();
    } else {
      setFeedback({
        productId: product.id,
        ok: false,
        text: cartErrorCopy(result.code, locale),
      });
    }
  }

  return (
    <section
      aria-label={tr(locale, `รายการสินค้า ${products.length} รายการ`, `Product shortlist (${products.length})`)}
      className="chat-card-enter border border-ink/25 bg-chalk"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-ink/25 bg-paper px-3 py-2.5 sm:px-4">
        <p className="font-display text-base font-bold text-ink">
          {tr(locale, `รายการสินค้าที่ค้นพบ (${products.length})`, `Catalog shortlist (${products.length})`)}
        </p>
        {totalCartUnits > 0 && cart ? (
          <Link
            className="inline-flex min-h-11 items-center text-sm font-semibold text-hivis-ink underline underline-offset-4 hover:text-ink"
            href={localePath(locale, "/cart")}
          >
            {tr(locale, `ตะกร้า ${totalCartUnits} ชิ้น · ${cart.subtotalThb}`, `Cart: ${totalCartUnits} · ${cart.subtotalThb}`)}
          </Link>
        ) : null}
      </div>

      <ul className="divide-y divide-dashed divide-ink/20">
        {visible.map((product, index) => {
          const inStock = product.stock > 0;
          const category = asCatalogCategory(product.category);
          const inCartQty = cartQuantityFor(cart, product.id);
          const isPending = pendingId === product.id;
          const rowFeedback = feedback?.productId === product.id ? feedback : null;

          return (
            <li
              className="chat-card-enter flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"
              key={product.id}
              style={{ "--enter-delay": staggerDelay(index) } as React.CSSProperties}
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="relative size-14 shrink-0 overflow-hidden border border-ink/15 bg-paper sm:size-16">
                  <ProductMedia
                    alt=""
                    category={category}
                    className="h-full w-full"
                    locale={locale}
                    productId={product.id}
                    sizes="64px"
                    sku={product.sku}
                    variant="compact"
                  />
                </div>
                <div className="min-w-0">
                  <p className="store-label text-graphite">
                    {tr(locale, categoryCopy[category].nameTh, categoryCopy[category].nameEn)}
                    {product.sku ? <span className="ml-1.5 font-mono text-xs text-soot">{product.sku}</span> : null}
                  </p>
                  <h3 className="font-display text-base leading-snug font-bold text-ink">
                    <Link className="hover:text-hivis-ink hover:underline underline-offset-4" href={localePath(locale, `/shop/${product.id}`)}>
                      {tr(locale, product.nameTh, product.nameEn)}
                    </Link>
                  </h3>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="font-mono text-base font-bold text-ink tabular-nums">{product.priceThb}</span>
                    <span className={cn("text-sm font-medium", inStock ? "text-success" : "text-destructive")}>
                      {inStock
                        ? tr(locale, `มี ${product.stock} ชิ้น`, `${product.stock} in stock`)
                        : tr(locale, "หมดสต็อก", "Out of stock")}
                    </span>
                    {inCartQty > 0 ? (
                      <span className="border border-blueprint/50 bg-paper px-1.5 py-0.5 text-sm font-medium text-blueprint">
                        {tr(locale, `ในตะกร้า ${inCartQty}`, `${inCartQty} in cart`)}
                      </span>
                    ) : null}
                  </div>
                  {rowFeedback ? (
                    <p
                      className={cn("mt-1 text-sm font-medium", rowFeedback.ok ? "text-success" : "text-destructive")}
                      role="status"
                    >
                      {rowFeedback.text}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  disabled={!inStock || Boolean(pendingId)}
                  onClick={() => void addItem(product)}
                  size="store"
                  type="button"
                  variant="store"
                >
                  {isPending
                    ? tr(locale, "กำลังใส่...", "Adding...")
                    : inStock
                      ? tr(locale, "เพิ่มลงตะกร้า", "Add to cart")
                      : tr(locale, "หมดสต็อก", "Out of stock")}
                </Button>
                <Link
                  className={cn(buttonVariants({ variant: "store-outline", size: "store" }), "px-3")}
                  href={localePath(locale, `/shop/${product.id}`)}
                >
                  {tr(locale, "ดูสินค้า", "View")}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      {hiddenCount > 0 || expanded ? (
        <div className="border-t border-ink/15 bg-paper px-3 py-2 sm:px-4">
          <Button
            className="w-full"
            onClick={() => setExpanded((value) => !value)}
            size="store"
            type="button"
            variant="store-outline"
          >
            {expanded
              ? tr(locale, "ย่อรายการ", "Show fewer")
              : tr(locale, `แสดงทั้งหมด (${products.length} รายการ)`, `Show all (${products.length} items)`)}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export function ChatCartDock({ cart, locale }: { cart: ChatCartSummary; locale: Locale }) {
  const totalUnits = cartUnits(cart);
  if (totalUnits <= 0) return null;

  return (
    <div
      aria-label={tr(locale, "สรุปตะกร้าปัจจุบัน", "Current cart summary")}
      className="chat-dock-enter flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-ink/20 bg-paper px-3 py-2 sm:px-4"
      role="region"
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-semibold text-ink">
          {tr(locale, `ตะกร้า ${totalUnits} ชิ้น`, `Cart: ${totalUnits} ${totalUnits === 1 ? "item" : "items"}`)}
        </span>
        <span className="font-mono text-base font-bold text-ink tabular-nums">{cart.subtotalThb}</span>
      </div>
      <Link
        className={cn(buttonVariants({ variant: "store-accent", size: "store" }), "px-3")}
        href={localePath(locale, "/cart")}
      >
        {tr(locale, "ไปที่ตะกร้า (ทดลอง)", "Demo checkout")}
      </Link>
    </div>
  );
}

export function ChatCartCard({ cart, locale }: { cart: ChatCartSummary; locale: Locale }) {
  return (
    <article className="chat-card-enter border border-ink/25 bg-chalk">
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
        <Link className={cn(buttonVariants({ variant: "store-accent", size: "store" }), "mt-3 inline-flex")} href={localePath(locale, "/cart")}>
          {tr(locale, "ไปที่ตะกร้าและชำระเงินทดลอง", "Go to cart & checkout")}
        </Link>
      </div>
    </article>
  );
}

export function ChatOrderCard({ order, locale }: { order: ChatOrderSummary; locale: Locale }) {
  const paid = order.status === "paid" || order.status === "fulfilled";
  return (
    <article className="chat-card-enter border border-ink/25 bg-chalk">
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
