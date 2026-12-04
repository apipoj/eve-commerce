import Link from "next/link";
import { ArrowLeft, Check, MessageSquare } from "lucide-react";
import { CheckoutSteps } from "@/components/shop/checkout-steps";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { formatShopDateTimeFor } from "@/lib/commerce/shop-time";
import { getLocale } from "@/lib/i18n/server";
import { localePath, tr } from "@/lib/i18n/locale";
import { paymentErrorCopy } from "@/lib/storefront/error-copy";
import { orderReference } from "@/lib/storefront/order-reference";
import { cn } from "@/lib/class-names";
import { markDemoPaymentPaid } from "../actions";

export async function generateMetadata() {
  const locale = await getLocale();
  return {
    title: tr(locale, "ชำระเงินทดลอง / Demo payment", "Demo payment"),
    description: "A mock payment page that never collects card numbers.",
  };
}

function toIso(value: Date | string | null) {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();
  const result = await appCheckout().readOrderByPaymentToken(token);

  if (!result.ok) {
    return (
      <section className="mx-auto max-w-2xl px-3 pt-6 pb-12 sm:px-6 sm:pt-10">
        <div className="border border-ink/30 bg-chalk">
          <DemoStamp label={tr(locale, "หน้าชำระเงินแบบทดลอง ไม่มีค่าใช้จ่ายจริง", "Demo payment page. Nothing is charged.")} />
          <div className="px-6 py-12 text-center">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {tr(locale, "ลิงก์ชำระเงินใช้ไม่ได้", "This payment link does not work")}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-soot sm:text-base">
              {paymentErrorCopy(result.code, locale)}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link className={cn(buttonVariants({ variant: "store", size: "store" }))} href={localePath(locale, "/shop")}>
                {tr(locale, "กลับไปหน้าร้าน", "Back to the shop")}
              </Link>
              <Link className={cn(buttonVariants({ variant: "store-outline", size: "store" }))} href={localePath(locale, "/chat")}>
                {tr(locale, "ขอลิงก์ในแชท", "Ask for a link in the chat")}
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
    createdAtLocal: formatShopDateTimeFor(locale, order.createdAt),
    paidAtLocal: formatShopDateTimeFor(locale, order.paidAt),
  };
  const timeline = [
    { label: tr(locale, "สร้างออเดอร์", "Order created"), time: view.createdAtLocal, iso: toIso(order.createdAt), done: true },
    { label: tr(locale, "ชำระเงินทดลอง", "Demo payment"), time: view.paidAtLocal, iso: toIso(order.paidAt), done: paid },
    {
      label: fulfilled ? tr(locale, "จัดส่งแล้ว (ทดลอง)", "Shipped (demo)") : tr(locale, "รอจัดส่ง (ทดลอง)", "Awaiting shipment (demo)"),
      time: formatShopDateTimeFor(locale, order.fulfilledAt),
      iso: toIso(order.fulfilledAt),
      done: fulfilled,
    },
  ];

  return (
    <section className="mx-auto max-w-2xl px-3 pt-5 pb-5 sm:px-6 sm:pt-8 sm:pb-12">
      {!cancelled ? <CheckoutSteps current={paid ? "receipt" : "pay"} locale={locale} /> : null}

      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          {cancelled
            ? tr(locale, "ยกเลิกออเดอร์แล้ว", "Order cancelled")
            : paid
              ? tr(locale, "ชำระเงินทดลองสำเร็จแล้ว", "Demo payment complete")
              : tr(locale, "ใบแจ้งชำระเงินทดลอง", "Demo payment slip")}
        </h1>
        <span className="text-sm font-medium text-soot">
          {tr(locale, "เลขอ้างอิง", "Reference")} <span className="font-mono font-semibold text-ink">{reference}</span>
        </span>
      </div>

      <div className="border border-ink/30 bg-chalk">
        <DemoStamp
          label={tr(locale, "ไม่มีการตัดเงินจริง", "No real charge")}
          tone={paid ? "paid" : "demo"}
        />

        {paid ? (
          <div className="border-b border-dashed border-ink/20 px-4 py-4 sm:px-6">
            <p className="flex items-start gap-2 text-base font-medium text-ink">
              <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-success" />
              <span>
                {tr(
                  locale,
                  "ออเดอร์ทดลองนี้บันทึกแล้ว ไม่มีการส่งพัสดุและไม่มีการเก็บเงินจริง",
                  "This demo order is saved. Nothing ships and nothing is charged.",
                )}
              </span>
            </p>
            {view.paidAtLocal ? (
              <p className="mt-1 pl-7 text-sm text-soot">
                {tr(locale, "ชำระเมื่อ:", "Paid on:")}{" "}
                <time className="font-mono text-ink tabular-nums" dateTime={toIso(order.paidAt)}>
                  {view.paidAtLocal}
                </time>
              </p>
            ) : null}

            <h2 className="sr-only">{tr(locale, "สถานะออเดอร์ทดลอง", "Demo order status")}</h2>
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
                      <span className="sr-only">{node.done
                        ? tr(locale, " (เสร็จแล้ว)", " (done)")
                        : tr(locale, " (ยังไม่เกิดขึ้น ร้านทดลองไม่มีการจัดส่ง)", " (not yet, the demo store does not ship)")}</span>
                    </p>
                    {node.time ? (
                      <time className="font-mono text-xs text-graphite tabular-nums" dateTime={node.iso}>
                        {node.time}
                      </time>
                    ) : (
                      <p className="text-sm text-graphite">{tr(locale, "ไม่มีการจัดส่งจริง", "Nothing really ships")}</p>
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
                <p className="font-display text-base font-bold text-ink">{tr(locale, item.nameTh, item.nameEn)}</p>
                {locale === "th" ? (
                  <p className="text-sm text-graphite" lang="en">
                    {item.nameEn}
                  </p>
                ) : null}
                <p className="mt-1 text-sm text-soot">
                  {tr(locale, "จำนวน", "Quantity")} <span className="font-mono font-semibold text-ink tabular-nums">× {item.quantity}</span>
                </p>
              </div>
              <p className="shrink-0 font-mono text-base font-bold text-ink tabular-nums">
                {formatThb(item.lineTotalThbSatang)}
              </p>
            </li>
          ))}
        </ul>

        <div className="flex items-baseline justify-between border-y border-dashed border-ink/25 bg-paper px-4 py-4 sm:px-6">
          <span className="store-label text-soot">{tr(locale, "ยอดรวมสุทธิ", "Net total")}</span>
          <span className="font-mono text-2xl font-bold text-ink tabular-nums">
            {formatThb(order.totalThbSatang)}
          </span>
        </div>

        <div className="border-b border-dashed border-ink/20 px-4 py-4 text-sm sm:px-6">
          <p className="store-label text-graphite">{tr(locale, "ที่อยู่จัดส่ง (ทดลอง)", "Delivery address (demo)")}</p>
          <p className="mt-1 text-base text-ink">{order.deliveryAddress}</p>
        </div>

        {cancelled ? <p className="px-4 py-5 text-base text-soot">{tr(locale, "ออเดอร์นี้ยกเลิกแล้ว ไม่ต้องชำระเงิน / This demo order was cancelled.", "This demo order was cancelled. There is nothing to pay.")}</p> : paid ? (
          <div className="px-4 py-5 sm:px-6">
            <h2 className="font-display text-base font-bold text-ink">{tr(locale, "ทำอะไรต่อได้บ้าง", "What you can do next")}</h2>
            <ul className="mt-3 flex flex-col gap-3 text-sm">
              <li>
                <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "w-full sm:w-auto")} href={localePath(locale, "/shop")}>
                  <ArrowLeft aria-hidden className="size-4" />
                  {tr(locale, "กลับไปหน้าร้าน", "Back to the shop")}
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
                  href={localePath(locale, "/chat")}
                >
                  <MessageSquare aria-hidden className="size-4" />
                  {tr(locale, "ถามแชทเรื่องออเดอร์นี้", "Ask the chat about this order")}
                </Link>
              </li>
              <li className="text-soot">
                {tr(locale, "เก็บเลขอ้างอิง", "Keep reference")} <span className="font-mono font-semibold text-ink">{reference}</span>{" "}
                {tr(locale, "ไว้ใช้ถามในแชท", "to ask about it in the chat")}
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
              {tr(
                locale,
                "กดเพื่อจำลองการชำระเงิน ระบบไม่มีช่องกรอกเลขบัตรและไม่ตัดเงินจริง",
                "Press to simulate paying. There are no card fields and nothing is charged.",
              )}
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
