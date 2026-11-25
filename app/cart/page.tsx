import Link from "next/link";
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

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-10 flex items-end justify-between border-b border-rule pb-4">
        <div>
          <div className="label-mono mb-2 text-graphite">FORM 03 · CART</div>
          <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-none font-bold text-ink">
            ตะกร้า <span className="font-medium text-graphite italic">/ Cart.</span>
          </h1>
        </div>
        <Link className="label-mono hidden text-graphite transition-colors hover:text-hivis md:inline" href="/shop">
          ← เลือกซื้อสินค้าเพิ่ม
        </Link>
      </div>

      {error ? (
        <p className="mb-6 border border-hivis bg-hivis/10 px-4 py-3 text-ink" role="alert">
          {error}
        </p>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="border border-dashed border-rule bg-chalk px-6 py-20 text-center">
          <div className="label-mono mb-4 text-graphite">EMPTY CART</div>
          <h2 className="font-display text-3xl leading-tight font-bold text-ink md:text-4xl">
            ตะกร้าของคุณยังว่าง
            <br />
            <span className="font-medium text-graphite italic">เริ่มเลือกซื้อ</span>
            <span className="text-hivis">.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-graphite">เลือกสินค้าจากแค็ตตาล็อกตัวอย่าง หรือถามร้านในแชทเว็บ</p>
          <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-8")} href="/shop">
            เลือกซื้อสินค้า →
          </Link>
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-8">
            <div className="border border-rule bg-chalk">
              <div className="flex items-center justify-between border-b border-rule px-6 py-3">
                <div className="label-mono text-ink">/ CART</div>
                <div className="label-mono text-graphite">{cart.items.length} ITEMS</div>
              </div>
              <ul className="divide-y divide-ink/10">
                {cart.items.map((item, index) => (
                  <li className="grid items-center gap-4 px-6 py-5 hover:bg-paper md:grid-cols-[3rem_4.5rem_1fr_auto]" key={item.productId}>
                    <div className="label-mono hidden text-graphite md:block">{String(index + 1).padStart(2, "0")}</div>
                    <ProductThumb alt={item.nameTh} className="hidden md:block" productId={item.productId} />
                    <div className="min-w-0">
                      <Link className="font-display text-lg font-semibold text-ink transition-colors hover:text-hivis" href={`/shop/${item.productId}`}>
                        {item.nameTh}
                      </Link>
                      <p className="text-sm text-graphite">{item.nameEn}</p>
                      <p className="label-mono mt-1 text-graphite">
                        {formatThb(item.priceThbSatang)} · คงเหลือ {item.stock}
                      </p>
                    </div>
                    <form action={updateCartItemAction} className="flex items-center gap-2">
                      <input name="productId" type="hidden" value={item.productId} />
                      <Input
                        aria-label={`จำนวนของ ${item.nameTh}`}
                        className="h-11 w-20 rounded-none border-ink text-center font-mono"
                        defaultValue={String(item.quantity)}
                        min={0}
                        name="quantity"
                        type="number"
                      />
                      <Button size="store" type="submit" variant="store-outline">
                        อัปเดต
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="border border-rule bg-chalk lg:col-span-4">
            <div className="border-b border-rule px-6 py-3">
              <div className="label-mono text-ink">/ SUMMARY</div>
            </div>
            <div className="px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="label-mono text-graphite">SUBTOTAL · รวม</span>
                <span className="font-mono text-2xl font-bold text-ink">{formatThb(cart.subtotalThbSatang)}</span>
              </div>
              <p className="mt-3 text-sm text-graphite">สินค้าจะถูกจองสต็อกเมื่อสร้างออเดอร์ การชำระเงินเป็นแบบทดลองเท่านั้น</p>
              <form action={createOrderAction} className="mt-6 flex flex-col gap-3">
                <label className="label-mono text-graphite" htmlFor="deliveryAddress">
                  ที่อยู่จัดส่ง / Delivery address
                </label>
                <Input
                  className="h-11 rounded-none border-ink bg-paper"
                  id="deliveryAddress"
                  name="deliveryAddress"
                  placeholder="123 ถนนสุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110"
                  required
                />
                <Button size="store" type="submit" variant="store">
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
