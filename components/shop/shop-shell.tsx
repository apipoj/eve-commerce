import type { ReactNode } from "react";
import Link from "next/link";
import { MessageSquare, Search, ShoppingCart } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileSearch } from "@/components/shop/mobile-search";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { categoryList } from "@/lib/catalog/category-copy";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { cn } from "@/lib/class-names";

async function cartCountForGuest() {
  try {
    const shopperId = await getOrSetGuestId();
    const cart = await appCheckout().getCart(shopperId);
    return cart.items.reduce((sum, item) => sum + item.quantity, 0);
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
  const cartCount = await cartCountForGuest();
  const year = new Date().getFullYear();
  const departments = categoryList();

  return (
    <div className="storefront flex min-h-screen flex-col">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:inline-flex focus:min-h-11 focus:items-center focus:border-2 focus:border-blueprint focus:bg-paper focus:px-4 focus:text-sm focus:font-semibold focus:text-ink"
        href="#main-content"
      >
        ข้ามไปเนื้อหา
      </a>

      <header className="sticky top-0 z-50 border-b border-ink/20 bg-paper">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1 px-2.5 sm:gap-2 sm:px-6 md:h-[4.5rem] md:gap-6">
          <Link
            className="inline-flex min-h-11 shrink-0 items-center gap-1 text-ink transition-colors hover:text-hivis-ink sm:gap-2"
            href="/shop"
          >
            <span className="font-display text-[15px] font-bold tracking-tight sm:text-2xl" lang="en">
              Eve Commerce
            </span>
            <span className="inline-block shrink-0 border border-ink bg-marker px-1 py-0.5 font-mono text-xs leading-none font-bold text-ink sm:px-1.5">
              DEMO
            </span>
          </Link>

          <form action="/shop" className="hidden flex-1 md:flex md:max-w-xl" method="get">
            <div className="flex w-full items-center border border-ink/40 bg-chalk transition-colors focus-within:border-blueprint">
              <Search aria-hidden className="ml-3 size-4 shrink-0 text-graphite" />
              <Input
                aria-label="ค้นหาสินค้า"
                className="h-11 min-h-11 flex-1 rounded-none border-0 bg-transparent px-2.5 text-base text-ink shadow-none placeholder:text-graphite placeholder:opacity-100 focus-visible:border-0 focus-visible:ring-0 md:text-sm dark:bg-transparent"
                name="q"
                placeholder="ค้นหา เช่น ผ้าขนหนู หรือ kettle"
                type="search"
              />
              <Button
                className="h-11 min-h-11 rounded-none border-0 border-l border-ink/25 bg-transparent px-4 font-sans text-sm font-medium text-ink hover:bg-ink hover:text-paper"
                size="none"
                type="submit"
                variant="plain"
              >
                ค้นหา
              </Button>
            </div>
          </form>

          <nav aria-label="เมนูหลัก" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <MobileSearch />

            <Link
              aria-label={cartCount > 0 ? `ตะกร้า มี ${cartCount} ชิ้น` : "ตะกร้า"}
              className="relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1 border border-ink/40 bg-chalk px-1.5 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper sm:gap-2 sm:px-3"
              href="/cart"
            >
              <ShoppingCart aria-hidden className="size-4 shrink-0" />
              <span className="hidden sm:inline">ตะกร้า</span>
              {cartCount > 0 ? (
                <span className="inline-flex min-w-5 items-center justify-center bg-hivis px-1 py-0.5 font-mono text-xs leading-none font-bold text-ink tabular-nums sm:px-1.5">
                  {cartCount}
                </span>
              ) : null}
            </Link>

            <Link
              className={cn(
                buttonVariants({ variant: "store", size: "store" }),
                "gap-1 px-2 sm:gap-2 sm:px-4",
              )}
              href="/chat"
            >
              <MessageSquare aria-hidden className="size-4 shrink-0" />
              <span className="sm:hidden">แชท</span>
              <span className="hidden sm:inline">แชทเว็บ</span>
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
                  ร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ สินค้าทั้งหมดเป็นรายการสมมติ คิดราคาเป็นบาท
                  และหน้าชำระเงินเป็นแบบทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง
                </p>
                <Link
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-marker underline underline-offset-4 hover:text-paper"
                  href="/shop/about"
                >
                  อ่านกติกาและคำถามที่พบบ่อย
                </Link>
              </div>

              <div className="md:col-span-4">
                <h2 className="font-display text-base font-semibold text-paper">หมวดสินค้า</h2>
                <ul className="mt-2 grid grid-cols-2 gap-x-4">
                  {departments.map((department) => (
                    <li key={department.id}>
                      <Link
                        className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                        href={`/shop?category=${department.id}`}
                      >
                        {department.nameTh}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="md:col-span-3">
                <h2 className="font-display text-base font-semibold text-paper">เมนูลัด</h2>
                <ul className="mt-2 flex flex-col">
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href="/shop"
                    >
                      สินค้าทั้งหมด
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href="/chat"
                    >
                      แชทเว็บ
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href="/cart"
                    >
                      ตะกร้า
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href="/pay/demo"
                    >
                      หน้าชำระเงินทดลอง
                    </Link>
                  </li>
                  <li>
                    <Link
                      className="inline-flex min-h-11 items-center text-sm text-paper/85 transition-colors hover:text-marker"
                      href="/shop/about"
                    >
                      เกี่ยวกับร้านทดลอง
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-paper/20 pt-6 text-sm text-paper/80 sm:flex-row sm:items-center">
              <p>© {year} Eve Commerce. แค็ตตาล็อกสินค้าตัวอย่างเท่านั้น</p>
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
              สินค้าทดลอง ไม่รับเลขบัตรและไม่ตัดเงินจริง
            </p>
            <nav aria-label="ลิงก์ท้ายหน้า" className="flex flex-wrap items-center gap-4">
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href="/shop"
              >
                สินค้าทั้งหมด
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href="/cart"
              >
                ตะกร้า
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href="/chat"
              >
                แชทเว็บ
              </Link>
              <Link
                className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:text-hivis-ink hover:underline"
                href="/shop/about"
              >
                เกี่ยวกับร้านทดลอง
              </Link>
            </nav>
          </div>
        </footer>
      ) : null}
    </div>
  );
}
