import Link from "next/link";
import { ArrowLeft, MessageSquare, Trash2 } from "lucide-react";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { ProductThumb } from "@/components/shop/product-media";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cn } from "@/lib/class-names";
import { createOrderAction, updateCartItemAction } from "./actions";

export const metadata = {
  title: "Cart",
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
          {error}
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
              เลือกสินค้าจากแค็ตตาล็อกตัวอย่าง หรือให้แชทเว็บช่วยค้นหาและใส่ตะกร้าให้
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
                      <p className="text-sm text-graphite">{item.nameEn}</p>
                      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                        <span className="font-mono font-semibold text-ink tabular-nums">
                          {formatThb(item.priceThbSatang)}
                        </span>
                        <span className="text-soot">คงเหลือ {item.stock} ชิ้น</span>
                      </div>
                    </div>
                    <p className="shrink-0 font-mono text-base font-bold text-ink tabular-nums">
                      {formatThb(item.priceThbSatang * item.quantity)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
                    <form action={updateCartItemAction} className="flex items-center gap-2">
                      <input name="productId" type="hidden" value={item.productId} />
                      <label className="sr-only" htmlFor={`qty-${item.productId}`}>
                        จำนวนของ {item.nameTh}
                      </label>
                      <Input
                        aria-label={`จำนวนของ ${item.nameTh}`}
                        className="h-11 w-20 rounded-none border border-ink bg-paper text-center font-mono text-base font-semibold text-ink tabular-nums dark:bg-paper"
                        defaultValue={String(item.quantity)}
                        id={`qty-${item.productId}`}
                        max={item.stock}
                        min={1}
                        name="quantity"
                        type="number"
                      />
                      <Button size="store" type="submit" variant="store-outline">
                        อัปเดต
                      </Button>
                    </form>

                    <form action={updateCartItemAction}>
                      <input name="productId" type="hidden" value={item.productId} />
                      <input name="quantity" type="hidden" value="0" />
                      <Button
                        aria-label={`ลบ ${item.nameTh} ออกจากตะกร้า`}
                        className="border-ink/30 bg-transparent text-soot hover:border-ink hover:bg-paper hover:text-ink"
                        size="store"
                        type="submit"
                        variant="store-outline"
                      >
                        <Trash2 aria-hidden className="size-4" />
                        <span>ลบ</span>
                      </Button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="border border-ink/30 bg-chalk lg:col-span-5">
            <DemoStamp label="ชำระเงินทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง" />

            <div className="p-4 sm:p-6">
              <h2 className="font-display text-lg font-bold text-ink">สรุปใบสั่งซื้อทดลอง</h2>

              <div className="mt-4 flex items-baseline justify-between border-y border-dashed border-ink/25 bg-paper px-4 py-3.5">
                <span className="store-label text-soot">ยอดรวมสุทธิ</span>
                <span className="font-mono text-2xl font-bold text-ink tabular-nums">
                  {formatThb(cart.subtotalThbSatang)}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-soot">
                ระบบจะจองสต็อกตัวอย่างเมื่อสร้างออเดอร์ และออกลิงก์ชำระเงินแบบทดลองให้ทันที
              </p>

              <form action={createOrderAction} className="mt-5 flex flex-col gap-3">
                <label className="store-label text-ink" htmlFor="deliveryAddress">
                  ที่อยู่จัดส่ง (Delivery address) <span aria-hidden className="text-destructive">*</span>
                </label>
                <Input
                  className="h-11 rounded-none border border-ink bg-paper px-3 text-sm text-ink placeholder:text-graphite placeholder:opacity-100 dark:bg-paper"
                  id="deliveryAddress"
                  name="deliveryAddress"
                  placeholder="เช่น 123 ถนนสุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110"
                  required
                />
                <Button className="mt-1 w-full" size="store" type="submit" variant="store">
                  ยืนยันสร้างออเดอร์ทดลอง
                </Button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
