import Link from "next/link";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { OwnerSignInForm } from "@/components/admin/sign-in-form";
import { demoOwnerConfig } from "@/lib/admin/demo-owner-policy";
import { env } from "@/lib/environment/env";
export const dynamic = "force-dynamic";
export default function OwnerSignInPage() {
  const { enabled, codeRequired } = demoOwnerConfig(env);
  // Owner admin is reached directly at /admin or here; public shop navigation stays shopper-focused.
  return <main className="mx-auto max-w-lg px-3 py-12 sm:px-6" id="admin-main">
    <section className="border border-ink/25 bg-chalk">
      <DemoStamp label="ร้านทดลอง ไม่มีการตัดเงินจริง" />
      <div className="p-5 sm:p-8">
        <h1 className="font-display text-2xl font-bold">จัดการร้านทดลอง</h1>
        <p className="mt-2 text-base text-soot">ดูยอดขาย ตรวจสต็อก และให้ผู้ช่วยแก้ข้อมูลหลังคุณอนุมัติ</p>
        <p className="mt-2 text-sm text-graphite" lang="en">Store owner demo. Sample products and mock payments only.</p>{enabled ? <OwnerSignInForm codeRequired={codeRequired} /> : <p className="mt-6 text-sm text-soot" role="status">ยังไม่เปิดให้เข้าสู่ระบบเจ้าของร้าน / Owner demo sign-in is disabled.</p>}<Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 hover:text-hivis-ink" href="/shop">กลับไปหน้าร้าน</Link>
      </div>
    </section>
  </main>;
}
