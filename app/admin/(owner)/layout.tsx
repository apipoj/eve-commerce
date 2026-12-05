import Link from "next/link";
import type { ReactNode } from "react";
import { requirePageOwner } from "@/lib/admin/authz";
import { AdminLocaleProvider } from "@/components/admin/admin-locale";
import { OwnerSignOut } from "@/components/admin/sign-out";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { LanguageSwitch } from "@/components/shop/language-switch";
import { tr } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
export default async function OwnerLayout({ children }: { children: ReactNode; }) {
  await requirePageOwner();
  const locale = await getLocale();
  return <AdminLocaleProvider locale={locale}>
    <header className="border-b border-ink/25 bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link className="inline-flex min-h-11 items-center font-display text-xl font-bold" href="/admin">{tr(locale, "เจ้าของร้าน", "Store owner")}</Link>
          <DemoStamp compact label={tr(locale, "ข้อมูลทดลอง", "Demo data")} />
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitch locale={locale} />
          <OwnerSignOut locale={locale} />
        </div>
      </div>
    </header>{children}</AdminLocaleProvider>;
}
