import Link from "next/link";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { OwnerSignInForm } from "@/components/admin/sign-in-form";
import { demoOwnerConfig } from "@/lib/admin/demo-owner-policy";
import { env } from "@/lib/environment/env";
import { LanguageSwitch } from "@/components/shop/language-switch";
import { tr } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
export const dynamic = "force-dynamic";
export default async function OwnerSignInPage() {
  const locale = await getLocale();
  const { enabled, codeRequired } = demoOwnerConfig(env);
  // Owner admin is reached directly at /admin or here; public shop navigation stays shopper-focused.
  return <main className="mx-auto max-w-lg px-3 py-12 sm:px-6" id="admin-main">
    <div className="mb-3 flex justify-end"><LanguageSwitch locale={locale} /></div>
    <section className="border border-ink/25 bg-chalk">
      <DemoStamp label={tr(locale, "ร้านทดลอง ไม่มีการตัดเงินจริง", "Demo store, no real charges")} />
      <div className="p-5 sm:p-8">
        <h1 className="font-display text-2xl font-bold">{tr(locale, "จัดการร้านทดลอง", "Manage the demo store")}</h1>
        <p className="mt-2 text-base text-soot">{tr(locale, "ดูยอดขาย ตรวจสต็อก และให้ผู้ช่วยแก้ข้อมูลหลังคุณอนุมัติ", "See sales, check stock, and let the assistant make changes after you approve them.")}</p>
        <p className="mt-2 text-sm text-graphite">{tr(locale, "เดโมเจ้าของร้าน มีเฉพาะสินค้าตัวอย่างและการชำระเงินจำลอง", "Store owner demo. Sample products and mock payments only.")}</p>{enabled ? <OwnerSignInForm codeRequired={codeRequired} locale={locale} /> : <p className="mt-6 text-sm text-soot" role="status">{tr(locale, "ยังไม่เปิดให้เข้าสู่ระบบเจ้าของร้าน", "Owner demo sign-in is disabled.")}</p>}<Link className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 hover:text-hivis-ink" href={tr(locale, "/shop", "/en/shop")}>{tr(locale, "กลับไปหน้าร้าน", "Back to the store")}</Link>
      </div>
    </section>
  </main>;
}
