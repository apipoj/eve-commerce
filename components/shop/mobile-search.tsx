"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localePath, tr, type Locale } from "@/lib/i18n/locale";

export function MobileSearch({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        aria-controls="mobile-shop-search"
        aria-expanded={open}
        aria-label={open ? tr(locale, "ปิดช่องค้นหา", "Close search") : tr(locale, "เปิดช่องค้นหา", "Open search")}
        className="size-11 shrink-0 px-0 md:hidden"
        onClick={() => setOpen((current) => !current)}
        size="none"
        type="button"
        variant="store-outline"
      >
        {open ? <X aria-hidden className="size-4" /> : <Search aria-hidden className="size-4" />}
      </Button>

      {open ? (
        <div
          className="absolute inset-x-0 top-full z-40 border-b border-ink/20 bg-chalk px-3 py-2.5 md:hidden"
          id="mobile-shop-search"
        >
          <form action={localePath(locale, "/shop")} className="flex items-center gap-2" method="get">
            <div className="flex flex-1 items-center border border-ink bg-paper px-3">
              <Search aria-hidden className="size-4 shrink-0 text-graphite" />
              <Input
                aria-label={tr(locale, "ค้นหาสินค้า", "Search products")}
                autoFocus
                className="h-11 min-h-11 rounded-none border-0 bg-transparent px-2.5 text-base text-ink shadow-none placeholder:text-graphite placeholder:opacity-100 focus-visible:ring-0 md:text-sm dark:bg-transparent"
                name="q"
                placeholder={tr(locale, "ค้นหา เช่น ผ้าขนหนู หรือ kettle", "Search, e.g. towel or kettle")}
                type="search"
              />
            </div>
            <Button size="store" type="submit" variant="store">
              {tr(locale, "ค้นหา", "Search")}
            </Button>
          </form>
        </div>
      ) : null}
    </>
  );
}
