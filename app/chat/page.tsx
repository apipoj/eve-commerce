import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";

export const metadata = {
  title: "Chat",
  description: "Web Chat for the Thai and English shopping agent is next.",
};

export default function ChatPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="type-page-title">แชทเว็บ / Web Chat</h1>
      <p className="type-body">
        ช่องทางหลักจะเป็น Web Chat ตามเฟรมเวิร์ก eve แต่ยังไม่มีคีย์โมเดลในรอบนี้ จึงยังไม่เปิดวงสนทนาจริง
      </p>
      <p className="type-body text-muted-foreground">
        The main channel will be eve Web Chat. Live agent turns are deferred until Captain
        approves a model key. This page is a UI placeholder built with the same UI SDK as the
        storefront.
      </p>
      <Link className={cn(buttonVariants())} href="/shop">
        เลือกสินค้าก่อน / Browse the catalog
      </Link>
    </div>
  );
}
