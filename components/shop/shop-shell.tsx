import type { ReactNode } from "react";
import Link from "next/link";
import { MessageSquare, Search, ShoppingCart } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export async function ShopShell({ children }: { children: ReactNode }) {
  await getOrSetGuestId();
  const cartCount = await cartCountForGuest();
  const year = new Date().getFullYear();
  const departments = categoryList();

  return (
    <div className="storefront">
      <div className="border-b border-rule bg-chalk">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="label-mono flex items-center gap-4 text-graphite sm:gap-6">
            <span>BKK · TH</span>
            <span className="hidden sm:inline">สินค้าตัวอย่างเท่านั้น</span>
          </div>
          <p className="label-mono text-graphite">ยังไม่รับชำระเงินจริง</p>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-rule bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 py-4 md:flex-row md:items-center md:gap-8 md:py-5">
            <Link className="flex shrink-0 items-baseline gap-2.5" href="/shop">
              <span className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Eve Commerce
              </span>
              <span className="label-mono hidden text-graphite sm:inline">/ GENERAL GOODS · TH</span>
            </Link>

            <form action="/shop" className="w-full flex-1 md:max-w-2xl" method="get">
              <div className="flex items-center border-b-2 border-ink transition-colors focus-within:border-hivis">
                <Search aria-hidden className="size-4 shrink-0 text-graphite" />
                <Input
                  aria-label="ค้นหาสินค้า"
                  className="h-11 min-h-11 rounded-none border-0 bg-transparent px-3 shadow-none focus-visible:border-0 focus-visible:ring-0"
                  name="q"
                  placeholder="ค้นหา เช่น ผ้าขนหนู หรือ kettle"
                  type="search"
                />
                <Button className="label-mono h-11 px-2 text-ink hover:bg-transparent hover:text-hivis" size="none" type="submit" variant="plain">
                  ค้นหา
                </Button>
              </div>
            </form>

            <div className="flex shrink-0 items-center justify-end gap-3 sm:gap-5">
              <Link className="group relative flex min-h-11 items-center gap-2" href="/cart">
                <span className="label-mono hidden text-ink transition-colors group-hover:text-hivis md:inline">
                  ตะกร้า
                </span>
                <span className="flex size-11 items-center justify-center border border-ink transition-colors group-hover:bg-ink group-hover:text-paper">
                  <ShoppingCart aria-hidden className="size-4" />
                  <span className="sr-only">ตะกร้า</span>
                </span>
                {cartCount > 0 ? (
                  <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center bg-hivis px-1 font-mono text-[10px] font-bold text-paper">
                    {cartCount}
                  </span>
                ) : null}
              </Link>
              <Link
                className={cn(buttonVariants({ variant: "store", size: "store" }), "hidden sm:inline-flex")}
                href="/chat"
              >
                แชทเว็บ
              </Link>
              <Link
                className="flex size-11 items-center justify-center border border-ink text-ink transition-colors hover:bg-ink hover:text-paper sm:hidden"
                href="/chat"
              >
                <MessageSquare aria-hidden className="size-4" />
                <span className="sr-only">แชทเว็บ</span>
              </Link>
            </div>
          </div>

          <nav
            aria-label="หมวดสินค้า"
            className="scrollbar-hide flex items-center gap-5 overflow-x-auto border-t border-rule-light py-2.5"
          >
            <span className="label-mono shrink-0 text-graphite">DEPT.</span>
            <Link className="label-mono shrink-0 whitespace-nowrap text-hivis transition-colors hover:text-ink" href="/chat">
              แชทเว็บ
            </Link>
            {departments.map((department) => (
              <Link
                className="label-mono shrink-0 whitespace-nowrap text-ink transition-colors hover:text-hivis"
                href={`/shop?category=${department.id}`}
                key={department.id}
              >
                {department.index} / {department.nameTh}
              </Link>
            ))}
            <span className="label-mono ml-auto hidden shrink-0 whitespace-nowrap text-hivis 2xl:inline">
              30 ITEMS · DEMO
            </span>
          </nav>
        </div>
      </header>

      <main>{children}</main>

      <footer className="mt-24 bg-ink text-paper">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="border-b border-paper/15 py-16">
            <div className="label-mono mb-4 text-paper/50">END OF FEED · TH</div>
            <p className="font-display text-4xl leading-[0.95] font-bold md:text-6xl lg:text-7xl">
              เลือกของใช้ทั่วไป
              <br />
              <span className="text-hivis">ถามร้านได้ในแชท.</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 py-12 md:grid-cols-3">
            <div>
              <div className="label-mono mb-3 text-paper/40">01 / SHOP</div>
              <ul className="space-y-2 text-sm text-paper/80">
                {departments.map((department) => (
                  <li key={department.id}>
                    <Link className="transition-colors hover:text-hivis" href={`/shop?category=${department.id}`}>
                      {department.nameTh}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="label-mono mb-3 text-paper/40">02 / HELP</div>
              <ul className="space-y-2 text-sm text-paper/80">
                <li>
                  <Link className="transition-colors hover:text-hivis" href="/chat">
                    แชทเว็บ
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-hivis" href="/cart">
                    ตะกร้า
                  </Link>
                </li>
                <li>
                  <Link className="transition-colors hover:text-hivis" href="/shop">
                    สินค้าทั้งหมด
                  </Link>
                </li>
              </ul>
            </div>
            <div className="col-span-2 md:col-span-1">
              <div className="label-mono mb-3 text-paper/40">03 / NOTE</div>
              <p className="text-sm leading-relaxed text-paper/80">
                สินค้าทั้งหมดเป็นของปลอม ราคาเป็นบาท และหน้าชำระเงินเป็นแบบทดลอง
                ไม่มีการรับหมายเลขบัตร และไม่มีการตัดเงินจริง
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-paper/15 py-6 md:flex-row md:items-center">
            <p className="label-mono text-paper/40">© {year} Eve Commerce. Demo catalog only.</p>
            <p className="label-mono text-paper/60">ของใช้ทั่วไป · TH / EN</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
