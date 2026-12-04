import Link from "next/link";
import type { ReactNode } from "react";
import { requirePageOwner } from "@/lib/admin/authz";
import { OwnerSignOut } from "@/components/admin/sign-out";
import { DemoStamp } from "@/components/shop/demo-stamp";
export default async function OwnerLayout({ children }: { children: ReactNode; }) {
  await requirePageOwner();
  return <>
    <header className="border-b border-ink/25 bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link className="inline-flex min-h-11 items-center font-display text-xl font-bold" href="/admin">เจ้าของร้าน</Link>
          <DemoStamp compact label="ข้อมูลทดลอง" />
        </div>
        <OwnerSignOut />
      </div>
    </header>{children}</>;
}
