import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Demo payment",
  description: "Create an order to get a signed mock payment link.",
};

export default function DemoPayIndexPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="mb-10 border-b border-rule pb-4">
        <div className="label-mono mb-2 text-graphite">FORM 04 · PAYMENT LINK</div>
        <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-none font-bold text-ink">
          ชำระเงิน <span className="font-medium text-graphite italic">/ Pay.</span>
        </h1>
      </div>
      <div className="border border-rule bg-chalk">
        <div className="border-b border-rule bg-hivis/10 px-6 py-3">
          <p className="label-mono text-hivis">DEMO · NO REAL PAYMENT</p>
        </div>
        <div className="px-6 py-8">
          <h2 className="font-display text-2xl font-bold text-ink">ต้องการลิงก์ชำระเงิน</h2>
          <p className="mt-3 text-graphite">
            ใส่สินค้าในตะกร้าแล้วสร้างออเดอร์ ระบบจะออกลิงก์ที่เซ็นลายเซ็นและมีวันหมดอายุให้
            หน้าชำระเงินเป็นแบบทดลองเท่านั้น ไม่มีการรับหมายเลขบัตร
          </p>
          <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-6")} href="/cart">
            ไปที่ตะกร้า →
          </Link>
        </div>
      </div>
    </section>
  );
}
