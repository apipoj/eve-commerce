import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Demo payment",
  description: "A mock payment page that never collects card numbers.",
};

export default function DemoPayPage() {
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
        <p className="type-body mt-2 text-muted-foreground">
          ในช่วง 27-30 พ.ย. จะเชื่อมกับลิงก์ที่เซ็นลายเซ็นแล้ว ตอนนี้ปุ่มด้านล่างแค่ยืนยันสถานะทดลอง
        </p>
      </div>
      <p className="type-section-title">ยอดที่ต้องชำระ / Amount due: ฿0.00</p>
      <Button type="button">Pay (demo)</Button>
    </div>
  );
}
