import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Demo payment",
  description: "Create an order to get a signed mock payment link.",
};

export default function DemoPayIndexPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <div className="rounded-lg border border-amber-500 bg-amber-50 px-4 py-3 text-amber-950 dark:bg-amber-950 dark:text-amber-50">
        <p className="type-label">DEMO: no real payment</p>
      </div>
      <h1 className="type-page-title">ต้องการลิงก์ชำระเงิน / A payment link is required</h1>
      <p className="type-body">
        ใส่สินค้าในตะกร้าแล้วสร้างออเดอร์ ระบบจะออกลิงก์ที่เซ็นลายเซ็นและมีวันหมดอายุให้
      </p>
      <Link className={cn(buttonVariants())} href="/cart">
        ไปที่ตะกร้า / Go to cart
      </Link>
    </div>
  );
}
