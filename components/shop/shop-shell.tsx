import type { ReactNode } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/class-names";
import { getOrSetGuestId } from "@/lib/auth/guest";

export async function ShopShell({ children }: { children: ReactNode }) {
  await getOrSetGuestId();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <Link className="type-section-title" href="/shop">
            Eve Commerce
          </Link>
          <nav className="flex items-center gap-2">
            <Link className={cn(buttonVariants({ size: "sm", variant: "ghost" }))} href="/shop">
              สินค้า / Shop
            </Link>
            <Link className={cn(buttonVariants({ size: "sm", variant: "ghost" }))} href="/cart">
              ตะกร้า / Cart
            </Link>
            <Link className={cn(buttonVariants({ size: "sm", variant: "ghost" }))} href="/chat">
              แชท / Chat
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
