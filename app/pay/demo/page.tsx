import Link from "next/link";
import { CheckoutSteps } from "@/components/shop/checkout-steps";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Demo payment",
  description: "Create an order to get a signed mock payment link.",
};

export default function DemoPayIndexPage() {
  return (
    <section className="mx-auto max-w-2xl px-3 pt-6 pb-12 sm:px-6 sm:pt-10">
      <CheckoutSteps current="pay" />
      <div className="mb-5">
        <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          หน้าชำระเงินทดลอง
        </h1>
      </div>

      <div className="border border-ink/30 bg-chalk">
        <DemoStamp label="หน้านี้เป็นแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง" />
        <div className="px-4 py-8 sm:px-6">
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            ยังไม่มีลิงก์ชำระเงิน
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-soot sm:text-base">
            เพิ่มสินค้าลงตะกร้าแล้วสร้างออเดอร์ทดลอง ระบบจะออกลิงก์ชำระเงินเฉพาะออเดอร์ให้โดยไม่มีการรับหมายเลขบัตร
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/cart">
              ไปที่ตะกร้า
            </Link>
            <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/shop">
              เลือกดูสินค้า
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
