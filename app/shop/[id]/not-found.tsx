import Link from "next/link";
import { MessageSquare, PackageX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getLocale } from "@/lib/i18n/server";
import { localePath, tr } from "@/lib/i18n/locale";

export default async function ProductNotFound() {
  const locale = await getLocale();
  return (
    <section className="mx-auto max-w-2xl px-3 pt-8 pb-16 sm:px-6 sm:pt-12">
      <div className="relative border border-ink/25 bg-chalk px-5 py-12 text-center sm:px-8">
        <span aria-hidden className="desk-crop-mark desk-crop-tl" />
        <span aria-hidden className="desk-crop-mark desk-crop-tr" />
        <span aria-hidden className="desk-crop-mark desk-crop-bl" />
        <span aria-hidden className="desk-crop-mark desk-crop-br" />
        <div className="mx-auto flex size-16 items-center justify-center border border-blueprint/40 bg-paper text-blueprint">
          <PackageX aria-hidden className="size-7" strokeWidth={1.25} />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold text-ink sm:text-3xl">{tr(locale, "ไม่พบสินค้านี้", "This product was not found")}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-soot sm:text-base">
          {tr(
            locale,
            "ลิงก์อาจพิมพ์ผิด หรือสินค้านี้ไม่อยู่ในแคตตาล็อกตัวอย่างแล้ว ลองค้นหาจากหน้าร้านหรือถามในแชทเว็บ",
            "The link may be mistyped, or the product is no longer in the sample catalog. Try searching from the shop or ask in the web chat.",
          )}
        </p>
        {locale === "th" ? (
          <p className="mx-auto mt-1 max-w-md text-sm text-graphite" lang="en">
            This item is not in the demo catalog.
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          <Link className={buttonVariants({ variant: "store", size: "store" })} href={localePath(locale, "/shop")}>
            {tr(locale, "กลับไปหน้าร้าน", "Back to the shop")}
          </Link>
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline underline-offset-4 hover:text-hivis-ink"
            href={localePath(locale, "/chat")}
          >
            <MessageSquare aria-hidden className="size-4" />
            {tr(locale, "ถามในแชทเว็บ", "Ask in the web chat")}
          </Link>
        </div>
      </div>
    </section>
  );
}
