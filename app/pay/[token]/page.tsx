import Link from "next/link";
import { ArrowLeft, Check, MessageSquare } from "lucide-react";
import { CheckoutSteps } from "@/components/shop/checkout-steps";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { formatShopDateTimeTh } from "@/lib/commerce/shop-time";
import { paymentErrorCopy } from "@/lib/storefront/error-copy";
import { orderReference } from "@/lib/storefront/order-reference";
import { cn } from "@/lib/class-names";
import { markDemoPaymentPaid } from "../actions";

export const metadata = {
  title: "ชำระเงินทดลอง / Demo payment",
  description: "A mock payment page that never collects card numbers.",
};

function toIso(value: Date | string | null) {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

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
              {paymentErrorCopy(result.code)}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href="/shop">
                กลับไปหน้าร้าน
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href="/chat">
                ขอลิงก์ในแชท
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const order = result.value;
  const fulfilled = order.status === "fulfilled";
  const cancelled = order.status === "cancelled";
  const paid = order.status === "paid" || fulfilled;
  const reference = orderReference(order.id);
  const view = {
    createdAtLocal: formatShopDateTimeTh(order.createdAt),
    paidAtLocal: formatShopDateTimeTh(order.paidAt),
  };
  const timeline = [
    { label: "สร้างออเดอร์", time: view.createdAtLocal, iso: toIso(order.createdAt), done: true },
    { label: "ชำระเงินทดลอง", time: view.paidAtLocal, iso: toIso(order.paidAt), done: paid },
    { label: fulfilled ? "จัดส่งแล้ว (ทดลอง)" : "รอจัดส่ง (ทดลอง)", time: formatShopDateTimeTh(order.fulfilledAt), iso: toIso(order.fulfilledAt), done: fulfilled },
  ];

  return (
    <section className="mx-auto max-w-2xl px-3 pt-5 pb-5 sm:px-6 sm:pt-8 sm:pb-12">
      {!cancelled ? <CheckoutSteps current={paid ? "receipt" : "pay"} /> : null}

      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          {cancelled ? "ยกเลิกออเดอร์แล้ว" : paid ? "ชำระเงินทดลองสำเร็จแล้ว" : "ใบแจ้งชำระเงินทดลอง"}
        </h1>
        <span className="text-sm font-medium text-soot">
          เลขอ้างอิง <span className="font-mono font-semibold text-ink">{reference}</span>
        </span>
      </div>

      <div className="border border-ink/30 bg-chalk">
        <DemoStamp
          label="ไม่มีการตัดเงินจริง"
          tone={paid ? "paid" : "demo"}
        />

        {paid ? (
          <div className="border-b border-dashed border-ink/20 px-4 py-4 sm:px-6">
            <p className="flex items-start gap-2 text-base font-medium text-ink">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
              <span>ออเดอร์ทดลองนี้บันทึกแล้ว ไม่มีการส่งพัสดุและไม่มีการเก็บเงินจริง</span>
            </p>
            {view.paidAtLocal ? (
              <p className="mt-1 pl-7 text-sm text-soot">
                ชำระเมื่อ:{" "}
                <time className="font-mono text-ink tabular-nums" dateTime={toIso(order.paidAt)}>
                  {view.paidAtLocal}
                </time>
              </p>
            ) : null}

            <h2 className="sr-only">สถานะออเดอร์ทดลอง</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-0">
              {timeline.map((node, index) => (
                <li
                  className="relative flex gap-3 sm:flex-col sm:gap-2 sm:pr-3"
                  key={node.label}
                >
                  <div className="flex items-center sm:w-full">
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center border-2",
                        node.done ? "border-blueprint bg-blueprint text-paper" : "border-ink/40 bg-paper",
                      )}
                    >
                      {node.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                    </span>
                    {index < timeline.length - 1 ? (
                      <span
                        aria-hidden
                        className={cn(
                          "hidden flex-1 sm:block",
                          timeline[index + 1]?.done ?"h-0.5 bg-blueprint" : "h-0 border-t-2 border-dashed border-ink/30",
                        )}
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className={cn("text-sm font-semibold", node.done ? "text-ink" : "text-graphite")}>
                      {node.label}
                      <span className="sr-only">{node.done ? " (เสร็จแล้ว)" : " (ยังไม่เกิดขึ้น ร้านทดลองไม่มีการจัดส่ง)"}</span>
                    </p>
                    {node.time ? (
                      <time className="font-mono text-xs text-graphite tabular-nums" dateTime={node.iso}>
                        {node.time}
                      </time>
                    ) : (
                      <p className="text-sm text-graphite">ไม่มีการจัดส่งจริง</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        <ul className="divide-y divide-dashed divide-ink/20">
          {order.items.map((item) => (
            <li className="flex items-start justify-between gap-4 px-4 py-4 sm:px-6" key={item.id}>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-ink">{item.nameTh}</p>
                <p className="text-sm text-graphite" lang="en">
                  {item.nameEn}
                </p>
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
          <span className="store-label text-soot">ยอดรวมสุทธิ</span>
          <span className="font-mono text-2xl font-bold text-ink tabular-nums">
            {formatThb(order.totalThbSatang)}
          </span>
        </div>

        <div className="border-b border-dashed border-ink/20 px-4 py-4 text-sm sm:px-6">
          <p className="store-label text-graphite">ที่อยู่จัดส่ง (ทดลอง)</p>
          <p className="mt-1 text-base text-ink">{order.deliveryAddress}</p>
        </div>

        {cancelled ? <p className="px-4 py-5 text-base text-soot">ออเดอร์นี้ยกเลิกแล้ว ไม่ต้องชำระเงิน / This demo order was cancelled.</p> : paid ? (
          <div className="px-4 py-5 sm:px-6">
            <h2 className="font-display text-base font-bold text-ink">ทำอะไรต่อได้บ้าง</h2>
            <ul className="mt-3 flex flex-col gap-3 text-sm">
              <li>
                <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "w-full sm:w-auto")} href="/shop">
                  <ArrowLeft aria-hidden className="size-4" />
                  กลับไปหน้าร้าน
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
                  href="/chat"
                >
                  <MessageSquare aria-hidden className="size-4" />
                  ถามแชทเรื่องออเดอร์นี้
                </Link>
              </li>
              <li className="text-soot">
                เก็บเลขอ้างอิง <span className="font-mono font-semibold text-ink">{reference}</span> ไว้ใช้ถามในแชท
              </li>
            </ul>
          </div>
        ) : (
          <form
            action={async () => {
              "use server";
              await markDemoPaymentPaid(token);
            }}
            className="px-4 py-5 sm:px-6"
          >
            <Button className="w-full" lang="en" size="store" type="submit" variant="store-accent">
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
