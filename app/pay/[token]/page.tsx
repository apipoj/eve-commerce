import { Button } from "@/components/ui/button";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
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
      <div className="mx-auto flex max-w-lg flex-col gap-4">
        <div className="rounded-lg border border-amber-500 bg-amber-50 px-4 py-3 text-amber-950 dark:bg-amber-950 dark:text-amber-50">
          <p className="type-label">DEMO: no real payment</p>
        </div>
        <h1 className="type-page-title">ชำระเงินไม่สำเร็จ / Payment link issue</h1>
        <p className="type-body">{result.message}</p>
      </div>
    );
  }

  const order = result.value;
  const paid = order.status === "paid";

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-6">
      <div className="rounded-lg border border-amber-500 bg-amber-50 px-4 py-3 text-amber-950 dark:bg-amber-950 dark:text-amber-50">
        <p className="type-label">DEMO: no real payment</p>
        <p className="type-supporting-body mt-1">
          หน้านี้เป็นตัวอย่างเท่านั้น ไม่มีการรับหมายเลขบัตร และไม่มีการตัดเงินจริง
        </p>
      </div>
      <div>
        <h1 className="type-page-title">ชำระเงินทดลอง / Demo payment</h1>
        <p className="type-caption mt-1">Order {order.id}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {order.items.map((item) => (
          <li className="flex justify-between gap-4 type-body" key={item.id}>
            <span>
              {item.nameTh} / {item.nameEn} × {item.quantity}
            </span>
            <span>{formatThb(item.lineTotalThbSatang)}</span>
          </li>
        ))}
      </ul>
      <p className="type-section-title">ยอดที่ต้องชำระ / Amount due: {formatThb(order.totalThbSatang)}</p>
      <p className="type-supporting-body text-muted-foreground">จัดส่งที่ / Ship to: {order.deliveryAddress}</p>
      {paid ? (
        <p className="type-body">ชำระเงินทดลองสำเร็จแล้ว / This demo order is marked paid.</p>
      ) : (
        <form
          action={async () => {
            "use server";
            await markDemoPaymentPaid(token);
          }}
        >
          <Button type="submit">Pay (demo)</Button>
        </form>
      )}
    </div>
  );
}
