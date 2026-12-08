"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";

export function CartBadge({ initialCount, locale }: { initialCount: number; locale: Locale }) {
  const pathname = usePathname();
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    // Web chat publishes the same sequenced guest-cart read to the dock and the badge.
    if (pathname !== "/chat" && pathname !== "/en/chat") setCount(initialCount);
  }, [initialCount, pathname]);

  useEffect(() => {
    function onCartUpdate(event: Event) {
      const detail = (event as CustomEvent<{ count: number }>).detail;
      if (Number.isInteger(detail?.count) && detail.count >= 0) setCount(detail.count);
    }
    window.addEventListener("eve-commerce:cart", onCartUpdate);
    return () => window.removeEventListener("eve-commerce:cart", onCartUpdate);
  }, []);

  return (
    <Link
      aria-label={
        count > 0
          ? tr(locale, `ตะกร้า มี ${count} ชิ้น`, `Cart, ${count} ${count === 1 ? "item" : "items"}`)
          : tr(locale, "ตะกร้า", "Cart")
      }
      className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1 border border-ink/40 bg-chalk px-1.5 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper sm:gap-2 sm:px-3"
      href={localePath(locale, "/cart")}
    >
      <ShoppingCart aria-hidden className="size-4 shrink-0" />
      <span className="hidden sm:inline">{tr(locale, "ตะกร้า", "Cart")}</span>
      {count > 0 ? (
        <span className="inline-flex min-w-5 items-center justify-center bg-hivis px-1 py-0.5 font-mono text-xs leading-none font-bold text-ink tabular-nums sm:px-1.5">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
