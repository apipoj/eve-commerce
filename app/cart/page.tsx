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
import { cn } from "@/lib/class-names";
import { createOrderAction } from "./actions";

export const metadata = {
  title: "ตะกร้า / Cart",
  description: "Review your demo cart and create a mock order.",
};

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const shopperId = await getOrSetGuestId();
  const { error } = await searchParams;
  const cart = await appCheckout().getCart(shopperId);
  const totalUnits = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section className="mx-auto max-w-6xl px-3 pt-5 pb-12 sm:px-6 sm:pt-8">
      <CheckoutSteps current="cart" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-ink/20 pb-4">
        <div>
          <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
            ตะกร้าสินค้า
          </h1>
          <p className="mt-1 text-sm text-soot">
            {cart.items.length > 0
              ? `${cart.items.length} รายการ (รวม ${totalUnits} ชิ้น)`
              : "ตรวจสอบรายการสินค้าและสร้างออเดอร์ทดลอง"}
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
          href="/shop"
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span>เลือกซื้อสินค้าเพิ่ม</span>
        </Link>
      </div>

      {error ? (
        <div
          className="mb-6 border border-destructive bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
          role="alert"
        >
          {cartErrorCopy(error)}
        </div>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="mx-auto max-w-2xl border border-ink/25 bg-chalk">
          <DemoStamp label="โหมดทดลอง ไม่มีค่าใช้จ่ายจริง" />
          <div className="px-6 py-12 text-center">
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              ยังไม่มีสินค้าในตะกร้า
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-soot sm:text-base">
              เลือกสินค้าจากแคตตาล็อกตัวอย่าง หรือให้แชทเว็บช่วยค้นหาและใส่ตะกร้าให้
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/shop">
                เลือกดูสินค้า
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/chat">
                <MessageSquare aria-hidden className="size-4" />
                <span>ถามร้านในแชทเว็บ</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <CartQuantityUpdates>
          <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="border border-ink/25 bg-chalk lg:col-span-7">
              <div className="flex items-center justify-between border-b border-dashed border-ink/25 bg-paper px-4 py-3 sm:px-5">
                <h2 className="font-display text-base font-bold text-ink">รายการในตะกร้า</h2>
                <span className="text-sm font-medium text-soot">
                  {cart.items.length} รายการ
                </span>
              </div>

              <ul className="divide-y divide-dashed divide-ink/20">
                {cart.items.map((item) => (
                  <li className="flex flex-col gap-4 px-4 py-4 sm:px-5" key={item.productId}>
                    <div className="flex items-start gap-3">
                      <ProductThumb alt={item.nameTh} productId={item.productId} sku={item.sku} />
                      <div className="min-w-0 flex-1">
                        <Link
                          className="font-display text-base leading-snug font-bold text-ink transition-colors hover:text-hivis-ink sm:text-lg"
                          href={`/shop/${item.productId}`}
                        >
                          {item.nameTh}
                        </Link>
                        <p className="text-sm text-graphite" lang="en">
                          {item.nameEn}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-graphite tabular-nums">{item.sku}</p>
                      </div>
                      <p className="shrink-0 font-mono text-base font-bold text-ink tabular-nums">
                        {formatThb(item.priceThbSatang * item.quantity)}
                      </p>
                    </div>

                    <CartQuantityStepper
                      initialQuantity={item.quantity}
                      maxStock={item.stock}
                      productId={item.productId}
                      productName={item.nameTh}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <aside className="border border-ink/30 bg-chalk lg:col-span-5">
              <DemoStamp label="ชำระเงินทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง" />

              <div className="p-4 sm:p-6">
                <h2 className="font-display text-lg font-bold text-ink">สรุปใบสั่งซื้อทดลอง</h2>

                <dl className="mt-4 border-y border-dashed border-ink/25 text-sm">
                  <div className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                    <dt className="text-soot">ยอดสินค้า ({totalUnits} ชิ้น)</dt>
                    <dd className="font-mono font-semibold text-ink tabular-nums">
                      {formatThb(cart.subtotalThbSatang)}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-ink/20 px-4 py-2.5">
                    <dt className="text-soot">ค่าจัดส่ง</dt>
                    <dd className="font-semibold text-ink">
                      <span className="font-mono tabular-nums">{demoShippingFeeLabel()}</span> (ทดลอง)
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-dashed border-ink/25 bg-paper px-4 py-3.5">
                    <dt className="store-label text-ink">ยอดรวม</dt>
                    <dd className="font-mono text-2xl font-bold text-ink tabular-nums">
                      {formatThb(cart.subtotalThbSatang)}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 text-sm leading-relaxed text-soot">
                  ระบบจะจองสต็อกตัวอย่างเมื่อสร้างออเดอร์ และออกลิงก์ชำระเงินแบบทดลองให้ทันที
                </p>

                <form action={createOrderAction} className="mt-5 flex flex-col gap-3">
                  <label className="store-label text-ink" htmlFor="deliveryAddress">
                    ที่อยู่จัดส่ง <span aria-hidden className="text-destructive">*</span>
                  </label>
                  <Input
                    className="h-11 rounded-none border border-ink bg-paper px-3 text-base text-ink placeholder:text-graphite placeholder:opacity-100 md:text-sm dark:bg-paper"
                    autoComplete="street-address"
                    id="deliveryAddress"
                    name="deliveryAddress"
                    aria-describedby="deliveryAddressHint"
                    placeholder="เช่น 99/9 ถนนสุขุมวิท กรุงเทพฯ 10110"
                    required
                  />
                  <p className="text-sm leading-relaxed text-soot" id="deliveryAddressHint">
                    ร้านนี้เป็นร้านทดลอง กรอกที่อยู่สมมติได้เลย ไม่ต้องใช้ที่อยู่จริง
                  </p>
                  <CartOrderSubmitButton />
                </form>
              </div>
            </aside>
          </div>
        </CartQuantityUpdates>
      )}
    </section>
  );
}
