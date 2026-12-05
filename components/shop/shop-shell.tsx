import type { ReactNode } from "react";
import Link from "next/link";
import { MessageSquare, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileSearch } from "@/components/shop/mobile-search";
import { CartBadge } from "@/components/shop/cart-badge";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { categoryList } from "@/lib/catalog/category-copy";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cartUnitCount } from "@/lib/commerce/cart-count";
import { LanguageSwitch } from "@/components/shop/language-switch";
import { getLocale } from "@/lib/i18n/server";
import { localePath, tr } from "@/lib/i18n/locale";
import { cn } from "@/lib/class-names";

async function cartCountForGuest() {
  try {
    const shopperId = await getOrSetGuestId();
    const cart = await appCheckout().getCart(shopperId);
    return cartUnitCount(cart.items);
  } catch {
    return 0;
  }
}

export async function ShopShell({
  children,
  footerVariant = "default",
}: {
  children: ReactNode;
  footerVariant?: "default" | "compact" | "none";
}) {
  await getOrSetGuestId();
  const locale = await getLocale();
  const p = (path: string) => localePath(locale, path);
  const cartCount = await cartCountForGuest();
  const year = new Date().getFullYear();
  const departments = categoryList();

  return (
    <div className="storefront flex min-h-screen flex-col">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:border-2 focus:border-blueprint focus:bg-paper focus:px-4 focus:text-sm focus:font-semibold focus:text-ink"
        href="#main-content"
      >
        {tr(locale, "ข้ามไปเนื้อหา", "Skip to content")}
      </a>

      <header className="sticky top-0 z-50 border-b border-ink/20 bg-paper">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-2 sm:gap-2 sm:px-6 md:h-[4.5rem] md:gap-6">
          <Link
            className="inline-flex min-h-11 shrink-0 items-center gap-1 text-ink transition-colors hover:text-hivis-ink sm:gap-2"
            href={p("/shop")}
          >
            <span className="font-display text-[14px] font-bold tracking-tight sm:text-2xl" lang="en">
              Eve Commerce
            </span>
            <span className="inline-block shrink-0 border border-ink bg-marker px-1 py-0.5 font-mono text-xs leading-none font-bold text-ink sm:px-1.5">
              DEMO
            </span>
          </Link>

          <form action={p("/shop")} className="hidden flex-1 md:flex md:max-w-xl" method="get">
            <div className="flex w-full items-center border border-ink/40 bg-chalk transition-colors focus-within:border-blueprint">
              <Search aria-hidden className="ml-3 size-4 shrink-0 text-graphite" />
              <Input
                aria-label={tr(locale, "ค้นหาสินค้า", "Search products")}
                className="h-11 min-h-11 flex-1 rounded-none border-0 bg-transparent px-2.5 text-base text-ink shadow-none placeholder:text-graphite placeholder:opacity-100 focus-visible:border-0 focus-visible:ring-0 md:text-sm dark:bg-transparent"
                name="q"
                placeholder={tr(locale, "ค้นหา เช่น ผ้าขนหนู หรือ kettle", "Search, e.g. towel or kettle")}
                type="search"
              />
              <Button
                className="h-11 min-h-11 rounded-none border-0 border-l border-ink/25 bg-transparent px-4 font-sans text-sm font-medium text-ink hover:bg-ink hover:text-paper"
                size="none"
                type="submit"
                variant="plain"
              >
                {tr(locale, "ค้นหา", "Search")}
              </Button>
            </div>
          </form>

          <nav aria-label={tr(locale, "เมนูหลัก", "Main menu")} className="flex shrink-0 items-center gap-1 sm:gap-2">
            <MobileSearch locale={locale} />

            <LanguageSwitch locale={locale} />

            <CartBadge initialCount={cartCount} locale={locale} />

            <Link
              className={cn(
                buttonVariants({ variant: "store", size: "store" }),
                "min-w-11 gap-1 px-2 sm:gap-2 sm:px-4",
              )}
              aria-label={tr(locale, "แชทเว็บ", "Web chat")}
              href={p("/chat")}
            >
              <MessageSquare aria-hidden className="size-4 shrink-0" />
              {/* The language switch needs the room on a 360px phone, so the label shows from sm up. */}
              <span className="hidden sm:inline">{tr(locale, "แชทเว็บ", "Web chat")}</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 focus:outline-none" id="main-content" tabIndex={-1}>
        {children}
      </main>

      {footerVariant === "default" ? (
        <footer className="mt-16 border-t-2 border-ink bg-ink text-paper">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="grid gap-10 md:grid-cols-12">
              <div className="md:col-span-5">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-2xl font-bold text-paper" lang="en">
                    Eve Commerce
                  </span>
                  <span className="border border-paper/30 bg-marker px-2 py-0.5 font-mono text-xs font-bold text-ink">
                    DEMO
                  </span>
                </div>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-paper/85">
                  {tr(
                    locale,
                    "ร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ สินค้าทั้งหมดเป็นรายการสมมติ คิดราคาเป็นบาท และหน้าชำระเงินเป็นแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง",
                    "A demo store for testing a shopping chat agent. Every product is a sample, prices are in Thai baht, and checkout is a mock that takes no card number and charges nothing.",
                  )}
                </p>
                <Link
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-marker underline underline-offset-4 hover:text-paper"
                  href={p("/shop/about")}
                >
                  {tr(locale, "อ่านกติกาและคำถามที่พบบ่อย", "Read the rules and FAQ")}
                </Link>
              </div>

              <div className="md:col-span-4">
                <h2 className="font-display text-base font-semibold text-paper">{tr(locale, "หมวดสินค้า", "Departments")}</h2>
                <ul className="mt-2 grid grid-cols-2 gap-x-4">
                  {departments.map((department) => (
                    <li key={department.id}>
                      <Link
                        className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                        href={p(`/shop?category=${department.id}`)}
                      >
                        {tr(locale, department.nameTh, department.nameEn)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-3">
                <h2 className="font-display text-base font-semibold text-paper">{tr(locale, "เมนูลัด", "Quick links")}</h2>
                <ul className="mt-2 flex flex-col">
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href={p("/shop")}
                    >
                      {tr(locale, "สินค้าทั้งหมด", "All products")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href={p("/chat")}
                    >
                      {tr(locale, "แชทเว็บ", "Web chat")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href={p("/cart")}
                    >
                      {tr(locale, "ตะกร้า", "Cart")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href={p("/pay/demo")}
                    >
                      {tr(locale, "หน้าชำระเงินทดลอง", "Demo payment page")}
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href={p("/shop/about")}
                    >
                      {tr(locale, "เกี่ยวกับร้านทดลอง", "About the demo store")}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-paper/20 pt-6 text-sm text-paper/80 sm:flex-row sm:items-center">
              <p>© {year} Eve Commerce. {tr(locale, "แคตตาล็อกสินค้าตัวอย่างเท่านั้น", "Sample catalog only.")}</p>
              <p className="font-mono text-xs text-paper/80">THB · TH / EN · DEMO</p>
            </div>
          </div>
        </footer>
      ) : null}

      {footerVariant === "compact" ? (
        <footer className="mt-12 border-t border-ink/20 bg-chalk text-ink">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-6">
            <p className="text-sm text-pretty text-soot">
              <span className="mr-2 inline-block border border-ink bg-marker px-1.5 py-0.5 font-mono text-xs font-bold text-ink">
                DEMO
              </span>
              {tr(locale, "สินค้าทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง", "Sample products. No card numbers, no real charge.")}
            </p>
            <nav aria-label={tr(locale, "ลิงก์ท้ายหน้า", "Footer links")} className="flex flex-wrap items-center gap-4">
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href={p("/shop")}
              >
                {tr(locale, "สินค้าทั้งหมด", "All products")}
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href={p("/cart")}
              >
                {tr(locale, "ตะกร้า", "Cart")}
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href={p("/chat")}
              >
                {tr(locale, "แชทเว็บ", "Web chat")}
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href={p("/shop/about")}
              >
                {tr(locale, "เกี่ยวกับร้านทดลอง", "About the demo store")}
              </Link>
            </nav>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
