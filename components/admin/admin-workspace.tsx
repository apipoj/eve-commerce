"use client";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { OwnerChat } from "./owner-chat";
import { cn } from "@/lib/class-names";
export function AdminWorkspace({ children, userId, liveTurnsEnabled, locale = "th" }: { children: ReactNode; userId: string; liveTurnsEnabled: boolean; locale?: "th" | "en"; }) {
  const en = locale === "en";
  const [tab, setTab] = useState<"overview" | "chat">("overview");
  return <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6" id="admin-main">
    <div aria-label={en ? "Store admin" : "หน้าจัดการร้าน"} className="mb-4 flex gap-2 lg:hidden" role="tablist">{([{ id: "overview", label: en ? "Overview" : "ภาพรวม" }, { id: "chat", label: en ? "Store assistant" : "ผู้ช่วยร้าน" }] as const).map((item) => <Button aria-controls={`admin-${item.id}`} aria-selected={tab === item.id} className="flex-1" id={`tab-${item.id}`} key={item.id} onClick={() => setTab(item.id)} role="tab" size="store" type="button" variant={tab === item.id ? "store" : "store-outline"}>{item.label}</Button>)}</div>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(22rem,1fr)]">
      <div aria-labelledby="tab-overview" className={cn("min-w-0", tab !== "overview" && "hidden lg:block")} id="admin-overview" role="tabpanel">{children}</div>
      <div aria-labelledby="tab-chat" className={cn("min-w-0", tab !== "chat" && "hidden lg:block")} id="admin-chat" role="tabpanel">
        <OwnerChat liveTurnsEnabled={liveTurnsEnabled} locale={locale} userId={userId} />
      </div>
    </div>
  </main>;
}
