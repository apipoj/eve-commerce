import Link from "next/link";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { CartOrderSubmitButton, CartQuantityStepper, CartQuantityUpdates } from "@/components/shop/cart-quantity-stepper";
import { CheckoutSteps } from "@/components/shop/checkout-steps";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { ProductThumb } from "@/components/shop/product-media";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { formatThb } from "@/lib/catalog/money";
import { demoShippingFeeLabel } from "@/lib/commerce/shipping";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cartErrorCopy } from "@/lib/storefront/error-copy";
import { getLocale } from "@/lib/i18n/server";
import { localePath, tr } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";
import { createOrderAction } from "./actions";

export async function generateMetadata() {
  const locale = await getLocale();
  return {
    title: tr(locale, "ตะกร้า / Cart", "Cart"),
    description: "Review your demo cart and create a mock order.",
  };
}

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const locale = await getLocale();
  const shopperId = await getOrSetGuestId();
  const { error } = await searchParams;
  const cart = await appCheckout().getCart(shopperId);
  const totalUnits = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section className="mx-auto max-w-6xl px-3 pt-5 pb-12 sm:px-6 sm:pt-8">
      <CheckoutSteps current="cart" locale={locale} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-ink/20 pb-4">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
            {tr(locale, "ตะกร้าสินค้า", "Your cart")}
          </h1>
          <p className="mt-1 text-sm text-soot">
            {cart.items.length > 0
              ? tr(
                  locale,
                  `${cart.items.length} รายการ (รวม ${totalUnits} ชิ้น)`,
                  `${cart.items.length} ${cart.items.length === 1 ? "line" : "lines"}, ${totalUnits} ${totalUnits === 1 ? "item" : "items"} in total`,
                )
              : tr(locale, "ตรวจสอบรายการสินค้าและสร้างออเดอร์ทดลอง", "Review your items and place a demo order")}
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
          href={localePath(locale, "/shop")}
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span>{tr(locale, "เลือกซื้อสินค้าเพิ่ม", "Keep shopping")}</span>
        </Link>
      </div>

      {error ? (
        <div
          className="mb-6 border border-destructive bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
          role="alert"
        >
          {cartErrorCopy(error, locale)}
        </div>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="mx-auto max-w-2xl border border-ink/25 bg-chalk">
          <DemoStamp label={tr(locale, "โหมดทดลอง ไม่มีค่าใช้จ่ายจริง", "Demo mode. Nothing is charged.")} />
          <div className="px-6 py-12 text-center">
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {tr(locale, "ยังไม่มีสินค้าในตะกร้า", "Your cart is empty")}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-soot sm:text-base">
              {tr(
                locale,
                "เลือกสินค้าจากแคตตาล็อกตัวอย่าง หรือให้แชทเว็บช่วยค้นหาและใส่ตะกร้าให้",
                "Pick something from the sample catalog, or ask the web chat to find it and add it for you.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href={localePath(locale, "/shop")}>
                {tr(locale, "เลือกดูสินค้า", "Browse products")}
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={localePath(locale, "/chat")}>
                <MessageSquare aria-hidden className="size-4" />
                <span>{tr(locale, "ถามร้านในแชทเว็บ", "Ask the store in the web chat")}</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <CartQuantityUpdates>
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="border border-ink/25 bg-chalk lg:col-span-7">
              <div className="flex items-center justify-between border-b border-dashed border-ink/25 bg-paper px-4 py-3 sm:px-5">
                <h2 className="font-display text-base font-bold text-ink">{tr(locale, "รายการในตะกร้า", "Items in your cart")}</h2>
                <span className="text-sm font-medium text-soot">
                  {tr(locale, `${cart.items.length} รายการ`, `${cart.items.length} ${cart.items.length === 1 ? "line" : "lines"}`)}
                </span>
              </div>

              <ul className="divide-y divide-dashed divide-ink/20">
                {cart.items.map((item) => (
                  <li className="flex flex-col gap-4 px-4 py-4 sm:px-5" key={item.productId}>
                    <div className="flex items-start gap-3">
                      <ProductThumb alt={tr(locale, item.nameTh, item.nameEn)} locale={locale} productId={item.productId} sku={item.sku} />
                      <div className="min-w-0 flex-1">
                        <Link
                          className="font-display text-base leading-snug font-bold text-ink transition-colors hover:text-hivis-ink sm:text-lg"
                          href={localePath(locale, `/shop/${item.productId}`)}
                        >
                          {tr(locale, item.nameTh, item.nameEn)}
                        </Link>
                        {locale === "th" ? (
                          <p className="text-sm text-graphite" lang="en">
                            {item.nameEn}
                          </p>
                        ) : null}
                        <p className="mt-0.5 font-mono text-xs text-graphite tabular-nums">{item.sku}</p>
                      </div>
                      <p className="shrink-0 font-mono text-base font-bold text-ink tabular-nums">
                        {formatThb(item.priceThbSatang * item.quantity)}
                      </p>
                    </div>

                    <CartQuantityStepper
                      initialQuantity={item.quantity}
                      locale={locale}
                      maxStock={item.stock}
                      productId={item.productId}
                      productName={tr(locale, item.nameTh, item.nameEn)}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <aside className="border border-ink/30 bg-chalk lg:col-span-5">
              <DemoStamp label={tr(locale, "ชำระเงินทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง", "Mock payment. No card numbers, no real charge.")} />

              <div className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-bold text-ink">{tr(locale, "สรุปใบสั่งซื้อทดลอง", "Demo order summary")}</h2>

                <dl className="mt-4 border-y border-dashed border-ink/25 text-sm">
                  <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                    <dt className="text-soot">{tr(locale, `ยอดสินค้า (${totalUnits} ชิ้น)`, `Items (${totalUnits})`)}</dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums">
                      {formatThb(cart.subtotalThbSatang)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-ink/20 px-4 py-2.5">
                    <dt className="text-soot">{tr(locale, "ค่าจัดส่ง", "Shipping")}</dt>
                    <dd className="font-semibold text-ink">
                      <span className="font-mono tabular-nums">{demoShippingFeeLabel()}</span> {tr(locale, "(ทดลอง)", "(demo)")}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-ink/25 bg-paper px-4 py-3.5">
                    <dt className="store-label text-ink">{tr(locale, "ยอดรวม", "Total")}</dt>
                    <dd className="font-mono text-2xl font-bold text-ink tabular-nums">
                      {formatThb(cart.subtotalThbSatang)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 text-sm leading-relaxed text-soot">
                  {tr(
                    locale,
                    "ระบบจะจองสต็อกตัวอย่างเมื่อสร้างออเดอร์ และออกลิงก์ชำระเงินแบบทดลองให้ทันที",
                    "Placing the order reserves sample stock and gives you a mock payment link right away.",
                  )}
                </p>

                <form action={createOrderAction} className="mt-5 flex flex-col gap-3">
                  <label className="store-label text-ink" htmlFor="deliveryAddress">
                    {tr(locale, "ที่อยู่จัดส่ง", "Delivery address")} <span aria-hidden className="text-destructive">*</span>
                  </label>
                  <Input
                    className="h-11 rounded-none border border-ink bg-paper px-3 text-base text-ink placeholder:text-graphite placeholder:opacity-100 md:text-sm dark:bg-paper"
                    autoComplete="street-address"
                    id="deliveryAddress"
                    name="deliveryAddress"
                    aria-describedby="deliveryAddressHint"
                    placeholder={tr(locale, "เช่น 99/9 ถนนสุขุมวิท กรุงเทพฯ 10110", "e.g. 99/9 Sukhumvit Rd, Bangkok 10110")}
                    required
                  />
                  <p className="text-sm leading-relaxed text-soot" id="deliveryAddressHint">
                    {tr(
                      locale,
                      "ร้านนี้เป็นร้านทดลอง กรอกที่อยู่สมมติได้เลย ไม่ต้องใช้ที่อยู่จริง",
                      "This is a demo store. Enter a made-up address, not a real one.",
                    )}
                  </p>
                  <CartOrderSubmitButton locale={locale} />
                </form>
              </div>
            </aside>
          </div>
        </CartQuantityUpdates>
      )}
    </section>
  );
}
