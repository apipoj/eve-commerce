"use client";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "@/components/admin/admin-locale";
import { tr } from "@/lib/i18n/locale";
export default function AdminError({ reset }: { reset: () => void; }) {
  const locale = useAdminLocale();
  return <main className="mx-auto max-w-2xl p-6" id="admin-main">
    <h1 className="font-display text-2xl font-bold">{tr(locale, "อ่านข้อมูลร้านไม่ได้", "Store data is unavailable")}</h1>
    <p className="mt-3 text-base text-soot" role="alert">{tr(locale, "กรุณาลองอีกครั้ง", "Please try again.")}</p>
    <Button className="mt-5" onClick={reset} size="store" type="button" variant="store">{tr(locale, "ลองอีกครั้ง", "Try again")}</Button>
  </main>;
}
