import type { Metadata } from "next";
import { demoShippingNoteEn, demoShippingNoteTh } from "@/lib/commerce/shipping";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DemoStamp } from "@/components/shop/demo-stamp";
import { catalogCategories, catalogSeedProducts } from "@/lib/catalog/seed-data";
import { productImageSrc } from "@/lib/catalog/product-images";
import { getLocale } from "@/lib/i18n/server";
import { localePath, openGraphLocale, tr, type Locale } from "@/lib/i18n/locale";
import { pageAlternates } from "@/lib/storefront/seo";

const productCount = catalogSeedProducts.length;
const photoCount = catalogSeedProducts.filter((product) => productImageSrc(product.id)).length;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const alternates = pageAlternates(locale, "/shop/about");
  const title = tr(locale, "เกี่ยวกับร้านทดลอง / About this demo store", "About this demo store");
  return {
    title,
    description: tr(
      locale,
      "Eve Commerce เป็นร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ สินค้าเป็นรายการสมมติ ชำระเงินและจัดส่งแบบทดลอง / A demo store for testing a shopping chat agent. Sample products, mock payment, nothing ships.",
      "Eve Commerce is a demo store for testing a shopping chat agent. Sample products, mock payment, nothing ships.",
    ),
    alternates,
    openGraph: {
      title,
      description: "Demo store facts, rules and five honest answers.",
      url: alternates.canonical,
      siteName: "Eve Commerce (demo)",
      locale: openGraphLocale(locale),
      type: "website",
    },
  };
}

const facts: Array<{ term: string; termEn: string; th: string; en: string }> = [
  { term: "ประเภทร้าน", termEn: "Store type", th: "ร้านค้าตัวอย่าง ไม่ใช่ร้านค้าจริง", en: "Demo store, not a real business" },
  {
    term: "สินค้า",
    termEn: "Products",
    th: `${productCount} รายการ ใน ${catalogCategories.length} หมวด เป็นรายการสมมติทั้งหมด`,
    en: `${productCount} sample items in ${catalogCategories.length} departments`,
  },
  { term: "สกุลเงิน", termEn: "Currency", th: "บาท (THB)", en: "Thai baht (THB)" },
  { term: "ภาษา", termEn: "Languages", th: "ไทยและอังกฤษ ทั้งหน้าร้านและแชทเว็บ", en: "Thai and English, in the shop and in the web chat" },
  { term: "การชำระเงิน", termEn: "Payment", th: "แบบทดลอง ไม่มีช่องกรอกเลขบัตร ไม่ตัดเงินจริง", en: "Mock payment, no card fields, no charge" },
  { term: "การจัดส่ง", termEn: "Shipping", th: demoShippingNoteTh(), en: demoShippingNoteEn() },
  { term: "การคืนสินค้า", termEn: "Returns", th: "ไม่มี เพราะไม่มีการขายจริง (ทดลอง)", en: "None, no real sale takes place" },
];

const rules: Array<{ th: string; en: string }> = [
  { th: "สินค้าและราคาทั้งหมดใช้เพื่อทดสอบหน้าร้านและแชทเว็บเท่านั้น", en: "All products and prices exist only to test the storefront and the web chat." },
  { th: "กรอกที่อยู่สมมติในตะกร้า อย่าใส่ที่อยู่จริงหรือข้อมูลส่วนตัว", en: "Use a made-up address in the cart. Do not enter a real address or personal details." },
  { th: "หน้าชำระเงินมีปุ่มชำระเงินทดลองปุ่มเดียว ไม่มีช่องกรอกเลขบัตรและไม่ตัดเงินจริง", en: "The payment page has one demo pay button. There are no card fields and nothing is charged." },
  { th: "สต็อกตัวอย่างลดลงเมื่อสร้างออเดอร์ทดลอง ตัวเลขจึงเปลี่ยนได้ระหว่างใช้งาน", en: "Sample stock goes down when you place a demo order, so the numbers can change while you use the store." },
  { th: "ผู้ช่วย AI อ่านแคตตาล็อกได้ที่ /llms.txt และ /api/catalog แบบอ่านอย่างเดียว", en: "AI assistants can read the catalog, read only, at /llms.txt and /api/catalog." },
];

const faq: Array<{ q: string; qEn: string; a: string; aEn: string }> = [
  {
    q: "สินค้าในร้านนี้ส่งถึงบ้านจริงไหม",
    qEn: "Do these products really ship?",
    a: "ไม่ส่งจริง สินค้าทั้งหมดเป็นรายการตัวอย่างสำหรับทดสอบหน้าร้านและแชท ไม่มีการจัดส่งพัสดุ (ทดลอง)",
    aEn: "No. Every item is a sample listing for testing the store and the chat agent. Nothing ships.",
  },
  {
    q: "กดชำระเงินแล้วจะถูกตัดเงินหรือต้องกรอกบัตรไหม",
    qEn: "Will paying charge me or ask for a card?",
    a: "ไม่ถูกตัดเงินและไม่มีช่องกรอกเลขบัตร ปุ่มชำระเงินทดลองแค่เปลี่ยนสถานะใบเสร็จเป็นชำระแล้ว",
    aEn: "No. There are no card fields and no charge. The demo pay button only marks the demo slip as paid.",
  },
  {
    q: "ที่อยู่จัดส่งที่กรอกในตะกร้าเอาไปใช้ทำอะไร",
    qEn: "What happens to the address I type in the cart?",
    a: "ใช้แสดงบนใบแจ้งชำระและใบเสร็จทดลองเท่านั้น กรุณาใช้ที่อยู่สมมติ เช่น 99 ถนนตัวอย่าง เขตทดลอง กรุงเทพฯ",
    aEn: "It only appears on the demo payment slip and receipt. Please use a made-up address.",
  },
  {
    q: "ทำไมสินค้าบางชิ้นเป็นภาพลายเส้นแทนรูปถ่าย",
    qEn: "Why do some items show a drawing instead of a photo?",
    a: `แคตตาล็อกตัวอย่างมีรูปถ่าย ${photoCount} รายการ ส่วนที่เหลือใช้แผ่นแบบสินค้าที่บอกรหัสสินค้า หมวด และขนาด`,
    aEn: `The demo catalog has ${photoCount} photos. The other items use a blueprint plate with the SKU, department and size.`,
  },
  {
    q: "คืนสินค้าหรือยกเลิกออเดอร์ทดลองได้ไหม",
    qEn: "Can I return items or cancel a demo order?",
    a: "ไม่ต้องคืนเงินเพราะไม่มีการเก็บเงินจริง และไม่มีการคืนสินค้า (ทดลอง) ถ้าอยากลองใหม่ กลับไปหน้าร้านหรือเริ่มแชทใหม่ได้เลย",
    aEn: "No refund is needed because nothing is charged, and there are no returns. To test again, go back to the store or start a new chat.",
  },
];

export default async function AboutPage() {
  const locale = await getLocale();
  return (
    <div className="mx-auto max-w-3xl px-3 pt-5 pb-12 sm:px-6 sm:pt-8">
      <nav aria-label={tr(locale, "เส้นทางหน้า", "Breadcrumb")} className="mb-4 flex flex-wrap items-center gap-1 border-b border-ink/15 pb-2 text-sm">
        <Link
          className="inline-flex min-h-11 items-center px-1 text-soot transition-colors hover:text-hivis-ink hover:underline"
          href={localePath(locale, "/shop")}
        >
          {tr(locale, "หน้าร้าน", "Shop")}
        </Link>
        <span aria-hidden className="px-1 text-graphite">
          /
        </span>
        <span aria-current="page" className="inline-flex min-h-11 items-center px-1 font-medium text-ink">
          {tr(locale, "เกี่ยวกับร้านทดลอง", "About the demo store")}
        </span>
      </nav>

      <h1 className="font-display text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
        {tr(locale, "เกี่ยวกับร้านทดลอง Eve Commerce", "About the Eve Commerce demo store")}
      </h1>
      {locale === "th" ? (
        <p className="mt-1 text-base text-graphite" lang="en">
          About this demo store
        </p>
      ) : null}
      <p className="mt-4 text-base leading-relaxed text-ink">
        {tr(
          locale,
          "Eve Commerce เป็นร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ เลือกสินค้าจากหน้าร้านหรือสั่งผ่านแชทเว็บได้ ออเดอร์และการชำระเงินทั้งหมดเป็นแบบทดลอง",
          "Eve Commerce is a demo store for testing a shopping chat agent. Pick products from the shop or order through the web chat. Every order and payment is a demo.",
        )}
      </p>
      {locale === "th" ? (
        <p className="mt-2 text-sm leading-relaxed text-soot" lang="en">
          Eve Commerce is a demo store for testing a shopping chat agent. Orders and payments are demo only.
        </p>
      ) : null}

      <div className="mt-6 border border-ink/25 bg-chalk">
        <DemoStamp label={tr(locale, "ร้านทดลอง ไม่มีการเก็บเงินหรือจัดส่งจริง", "Demo store. Nothing is charged or shipped.")} />
        <section aria-labelledby="facts-title" className="px-4 py-5 sm:px-6">
          <h2 className="font-display text-xl font-bold text-ink" id="facts-title">
            {tr(locale, "ข้อมูลร้าน", "Store facts")}{" "}
            {locale === "th" ? (
              <span className="text-sm font-medium text-graphite" lang="en">
                Store facts
              </span>
            ) : null}
          </h2>
          <dl className="mt-3 divide-y divide-ink/15 border-y border-ink/20 text-sm">
            {facts.map((fact) => (
              <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-3" key={fact.term}>
                <dt className="store-label text-graphite">{tr(locale, fact.term, fact.termEn)}</dt>
                <dd className="text-ink">
                  {tr(locale, fact.th, fact.en)}
                  {locale === "th" ? (
                    <>
                      {" "}
                      <span className="text-graphite" lang="en">
                        / {fact.en}
                      </span>
                    </>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section aria-labelledby="rules-title" className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink" id="rules-title">
          {tr(locale, "กติการ้านทดลอง", "Demo rules")}{" "}
          {locale === "th" ? (
            <span className="text-sm font-medium text-graphite" lang="en">
              Demo rules
            </span>
          ) : null}
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-base leading-relaxed text-ink">
          {rules.map((rule) => (
            <li className="flex gap-3" key={rule.en}>
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 bg-blueprint" />
              <span>{tr(locale, rule.th, rule.en)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="faq-title" className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink" id="faq-title">
          {tr(locale, "คำถามที่พบบ่อย", "FAQ")}{" "}
          {locale === "th" ? (
            <span className="text-sm font-medium text-graphite" lang="en">
              FAQ
            </span>
          ) : null}
        </h2>
        <div className="mt-3 divide-y divide-ink/15 border-y border-ink/20">
          {faq.map((item) => (
            <div className="py-5" key={item.qEn}>
              <h3 className="font-display text-lg leading-snug font-bold text-ink">{tr(locale, item.q, item.qEn)}</h3>
              {locale === "th" ? (
                <p className="text-sm text-graphite" lang="en">
                  {item.qEn}
                </p>
              ) : null}
              <p className="mt-2 text-base leading-relaxed text-ink">{tr(locale, item.a, item.aEn)}</p>
              {locale === "th" ? (
                <p className="mt-1 text-sm leading-relaxed text-soot" lang="en">
                  {item.aEn}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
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
  );
}
