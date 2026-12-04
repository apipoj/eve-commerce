import Link from "next/link";
import { CheckoutSteps } from "@/components/shop/checkout-steps";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { buttonVariants } from "@/components/ui/button";
import { getLocale } from "@/lib/i18n/server";
import { localePath, tr } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

export async function generateMetadata() {
  return {
    title: "Demo payment",
    description: "Create an order to get a signed mock payment link.",
  };
}

export default async function DemoPayIndexPage() {
  const locale = await getLocale();
  return (
    <section className="mx-auto max-w-2xl px-3 pt-6 pb-12 sm:px-6 sm:pt-10">
      <CheckoutSteps current="pay" locale={locale} />
      <div className="mb-5">
        <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          {tr(locale, "หน้าชำระเงินทดลอง", "Demo payment page")}
        </h1>
      </div>

      <div className="border border-ink/30 bg-chalk">
        <DemoStamp label={tr(locale, "หน้านี้เป็นแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง", "This page is a demo. No card numbers, no real charge.")} />
        <div className="px-4 py-8 sm:px-6">
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            {tr(locale, "ยังไม่มีลิงก์ชำระเงิน", "No payment link yet")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-soot sm:text-base">
            {tr(
              locale,
              "เพิ่มสินค้าลงตะกร้าแล้วสร้างออเดอร์ทดลอง ระบบจะออกลิงก์ชำระเงินเฉพาะออเดอร์ให้โดยไม่มีการรับหมายเลขบัตร",
              "Add products to your cart and place a demo order. You get a payment link for that order, and no card number is ever taken.",
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href={localePath(locale, "/cart")}>
              {tr(locale, "ไปที่ตะกร้า", "Go to cart")}
            </Link>
            <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={localePath(locale, "/shop")}>
              {tr(locale, "เลือกดูสินค้า", "Browse products")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
