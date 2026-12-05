import type { Metadata } from "next";
import type { ReactNode } from "react";
import { tr } from "@/lib/i18n/locale";
import { getLocale } from "@/lib/i18n/server";
export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: tr(locale, "เจ้าของร้าน", "Store owner"), robots: { index: false, follow: false } };
}
export default async function AdminLayout({ children }: { children: ReactNode; }) {
  const locale = await getLocale();
  return <div className="storefront min-h-svh bg-paper text-ink">
    <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-chalk focus:p-4 focus:outline-2 focus:outline-blueprint" href="#admin-main">{tr(locale, "ข้ามไปเนื้อหา", "Skip to content")}</a>{children}</div>;
}
