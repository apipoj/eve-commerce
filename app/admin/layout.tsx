import type { Metadata } from "next";
import type { ReactNode } from "react";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "เจ้าของร้าน / Store owner", robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: ReactNode; }) {
  return <div className="storefront min-h-svh bg-paper text-ink">
    <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-chalk focus:p-4 focus:outline-2 focus:outline-blueprint" href="#admin-main">ข้ามไปเนื้อหา</a>{children}</div>;
}
