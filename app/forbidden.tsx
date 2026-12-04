import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
export default function Forbidden() {
  return <main className="storefront min-h-svh bg-paper p-6 text-ink"><h1 className="font-display text-2xl font-bold">403 สำหรับเจ้าของร้านเท่านั้น</h1><p className="my-4 text-base">บัญชีนี้ไม่มีสิทธิ์จัดการร้าน / Owner access required</p><Link className={buttonVariants({ variant: "store-outline", size: "store" })} href="/shop">กลับไปหน้าร้าน</Link></main>;
}
