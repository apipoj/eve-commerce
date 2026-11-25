import { Button, buttonVariants } from "@/components/ui/button";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cn } from "@/lib/class-names";
import Link from "next/link";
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
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
        <PayMasthead />
        <div className="border border-dashed border-rule bg-chalk px-6 py-12 text-center">
          <p className="label-mono mb-4 text-hivis">LINK ERROR</p>
          <h1 className="font-display text-2xl font-bold text-ink md:text-3xl">ชำระเงินไม่สำเร็จ</h1>
          <p className="mt-3 text-graphite">{result.message}</p>
          <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-6")} href="/shop">
            กลับสู่ร้าน
          </Link>
        </div>
      </section>
    );
  }

  const order = result.value;
  const paid = order.status === "paid";

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      <PayMasthead orderId={order.id} />
      <div className="border border-rule bg-chalk">
        <div className={cn("flex items-center justify-between border-b border-rule px-6 py-3", paid ? "bg-blueprint text-paper" : "bg-hivis/10")}>
          <p className={cn("label-mono", paid ? "text-paper" : "text-hivis")}>
            {paid ? "/ STATUS · PAID" : "DEMO · NO REAL PAYMENT"}
          </p>
          <p className={cn("label-mono", paid ? "text-paper/80" : "text-graphite")}>ORDER</p>
        </div>
        <p className="border-b border-rule px-6 py-3 text-sm text-graphite">
          หน้านี้เป็นตัวอย่างเท่านั้น ไม่มีการรับหมายเลขบัตร และไม่มีการตัดเงินจริง
        </p>
        <ul className="divide-y divide-ink/10">
          {order.items.map((item) => (
            <li className="flex items-start justify-between gap-4 px-6 py-4" key={item.id}>
              <div>
                <p className="font-display font-semibold text-ink">
                  {item.nameTh} / {item.nameEn}
                </p>
                <p className="label-mono text-graphite">× {item.quantity}</p>
              </div>
              <p className="font-mono font-semibold text-ink">{formatThb(item.lineTotalThbSatang)}</p>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-rule bg-paper px-6 py-4">
          <span className="label-mono text-graphite">TOTAL · ยอดที่ต้องชำระ</span>
          <span className="font-mono text-2xl font-bold text-ink">{formatThb(order.totalThbSatang)}</span>
        </div>
        <p className="border-t border-rule px-6 py-4 text-sm text-graphite">จัดส่งที่ / Ship to: {order.deliveryAddress}</p>
        {paid ? (
          <div className="border-t border-rule px-6 py-8 text-center">
            <p className="font-display text-3xl font-bold text-ink">
              ชำระเงินทดลองสำเร็จแล้ว
              <span className="text-hivis">.</span>
            </p>
            <p className="mt-2 text-graphite">This demo order is marked paid.</p>
            <Link className={cn(buttonVariants({ variant: "store", size: "store" }), "mt-6")} href="/chat">
              เช็คสถานะในแชทเว็บ
            </Link>
          </div>
        ) : (
          <form
            action={async () => {
              "use server";
              await markDemoPaymentPaid(token);
            }}
            className="border-t border-rule px-6 py-6"
          >
            <Button className="w-full" size="store" type="submit" variant="store">
              Pay (demo)
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}

function PayMasthead({ orderId }: { orderId?: string }) {
  return (
    <div className="mb-10 flex items-end justify-between border-b border-rule pb-4">
      <div>
        <div className="label-mono mb-2 text-graphite">FORM 04 · PAYMENT LINK</div>
        <h1 className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-none font-bold text-ink">
          ชำระเงิน <span className="font-medium text-graphite italic">/ Pay.</span>
        </h1>
      </div>
      {orderId ? <p className="label-mono hidden text-graphite md:block">DEMO ORDER</p> : null}
    </div>
  );
}
