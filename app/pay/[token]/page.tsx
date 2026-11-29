import Link from "next/link";
import { ArrowLeft, Check, MessageSquare } from "lucide-react";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cn } from "@/lib/class-names";
import { markDemoPaymentPaid } from "../actions";

export const metadata = {
  title: "Demo payment",
  description: "A mock payment page that never collects card numbers.",
};

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await appCheckout().readOrderByPaymentToken(token);

  if (!result.ok) {
    return (
      <section className="mx-auto max-w-2xl px-3 pt-6 pb-12 sm:px-6 sm:pt-10">
        <div className="border border-ink/30 bg-chalk">
          <DemoStamp label="หน้าชำระเงินแบบทดลอง ไม่มีค่าใช้จ่ายจริง" />
          <div className="px-6 py-12 text-center">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              ลิงก์ชำระเงินใช้ไม่ได้
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-soot sm:text-base">
              {result.message}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/shop">
                กลับไปหน้าร้าน
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/cart">
                ไปที่ตะกร้า
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const order = result.value;
  const paid = order.status === "paid";

  return (
    <section className="mx-auto max-w-2xl px-3 pt-5 pb-12 sm:px-6 sm:pt-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          {paid ? "ใบยืนยันชำระเงินทดลอง" : "ใบแจ้งชำระเงินทดลอง"}
        </h1>
        <span className="text-sm font-medium text-soot">
          {order.items.length} รายการ
        </span>
      </div>

      <div className="border border-ink/30 bg-chalk">
        <DemoStamp
          label={
            paid
              ? "ชำระเงินทดลองแล้ว ไม่มีการตัดเงินจริง"
              : "หน้านี้เป็นแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง"
          }
          statusLabel={paid ? "ชำระแล้ว" : "รอชำระเงิน"}
          tone={paid ? "paid" : "demo"}
        />

        <ul className="divide-y divide-dashed divide-ink/20">
          {order.items.map((item) => (
            <li className="flex items-start justify-between gap-4 px-4 py-4 sm:px-6" key={item.id}>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-ink">{item.nameTh}</p>
                <p className="text-sm text-graphite">{item.nameEn}</p>
                <p className="mt-1 text-sm text-soot">
                  จำนวน <span className="font-mono font-semibold text-ink tabular-nums">× {item.quantity}</span>
                </p>
              </div>
              <p className="shrink-0 font-mono text-base font-bold text-ink tabular-nums">
                {formatThb(item.lineTotalThbSatang)}
              </p>
            </li>
          ))}
        </ul>

        <div className="flex items-baseline justify-between border-y border-dashed border-ink/25 bg-paper px-4 py-4 sm:px-6">
          <span className="store-label text-soot">{paid ? "ยอดที่ชำระแล้ว" : "ยอดที่ต้องชำระ"}</span>
          <span className="font-mono text-2xl font-bold text-ink tabular-nums">
            {formatThb(order.totalThbSatang)}
          </span>
        </div>

        <div className="border-b border-dashed border-ink/20 px-4 py-4 text-sm sm:px-6">
          <p className="store-label text-graphite">ที่อยู่จัดส่ง (Ship to)</p>
          <p className="mt-1 text-base text-ink">{order.deliveryAddress}</p>
        </div>

        {paid ? (
          <div className="px-4 py-8 text-center sm:px-6">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center bg-blueprint text-paper">
              <Check aria-hidden className="size-6" strokeWidth={2.5} />
            </div>
            <p className="font-display text-2xl font-bold text-ink sm:text-3xl">
              ชำระเงินทดลองสำเร็จแล้ว
            </p>
            <p className="mt-2 text-sm text-soot sm:text-base">
              This demo order is marked paid. ไม่มีการเรียกเก็บเงินจริง
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/chat">
                <MessageSquare aria-hidden className="size-4" />
                <span>เช็คสถานะในแชทเว็บ</span>
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/shop">
                <ArrowLeft aria-hidden className="size-4" />
                <span>กลับไปหน้าร้าน</span>
              </Link>
            </div>
          </div>
        ) : (
          <form
            action={async () => {
              "use server";
              await markDemoPaymentPaid(token);
            }}
            className="px-4 py-5 sm:px-6"
          >
            <Button className="w-full" size="store" type="submit" variant="store-accent">
              Pay (demo)
            </Button>
            <p className="mt-3 text-center text-sm text-soot">
              กดเพื่อจำลองการชำระเงิน ระบบไม่มีช่องกรอกเลขบัตรและไม่ตัดเงินจริง
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
