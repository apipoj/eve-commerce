import { categoryCopy } from "../catalog/category-copy.ts";
import { formatThb } from "../catalog/money.ts";
import { catalogCategories, type CatalogCategory } from "../catalog/seed-data.ts";
import { CATALOG_MAX_RESULTS, CATALOG_QUERY_MAX_LENGTH } from "./catalog-api.ts";
import { collectionPath, productPath } from "./seo.ts";

export const LLMS_CONTENT_TYPE = "text/markdown; charset=utf-8";

export type LlmsProduct = {
  id: string;
  sku: string;
  category: CatalogCategory;
  nameTh: string;
  nameEn: string;
  descriptionEn: string;
  priceThbSatang: number;
};

export function buildLlmsTxt({ origin, products }: { origin: string; products: readonly LlmsProduct[] }) {
  const lines: string[] = [];
  const add = (...next: string[]) => lines.push(...next);

  add(
    "# Eve Commerce (demo store)",
    "",
    `> Eve Commerce is a demo general-goods store in Thai and English, priced in THB, with a shopping chat agent. All ${products.length} products are sample listings. Orders are demo orders and payment is a mock: no card fields, no real charge, nothing ships.`,
    "",
    "ร้านค้าตัวอย่างสำหรับทดสอบแชทซื้อของ สินค้าทั้งหมดเป็นรายการสมมติ ราคาเป็นบาท ออเดอร์และการชำระเงินเป็นแบบทดลอง ไม่ตัดเงินจริงและไม่มีการจัดส่งจริง",
    "",
    "## Demo rules",
    "",
    "- Products are sample listings. Prices in Thai baht (THB) are for testing only.",
    "- Payment is a demo: the payment page has one \"Pay (demo)\" button, no card fields and no real charge.",
    "- Shipping is a demo: nothing ships. Use a made-up delivery address, never a real one.",
    "- Do not enter real personal data, card numbers or passwords on this site.",
    "- Stock counts are demo stock. They go down when a demo order is created.",
    "",
    "## How agents can shop",
    "",
    `1. Read the catalog as JSON: GET ${origin}/api/catalog . Optional \`q\` (up to ${CATALOG_QUERY_MAX_LENGTH} characters) and \`category\` (one of: ${catalogCategories.join(", ")}). Read only, up to ${CATALOG_MAX_RESULTS} items, every response has \`"demo": true\`.`,
    `2. Open a product page at ${origin}/shop/{id} (Thai) or ${origin}/en/shop/{id} (English). Both carry data-sku, data-price-satang, data-stock and data-demo-only attributes and one "เพิ่มลงตะกร้า" (add to cart) button.`,
    `3. Open ${origin}/cart (English: ${origin}/en/cart), type a made-up address into the single-line field #deliveryAddress, then press "ยืนยันสร้างออเดอร์ทดลอง" (confirm demo order). On the English page the button reads "Place demo order".`,
    "4. On the demo payment page press \"Pay (demo)\". The slip then reads \"ชำระเงินทดลองสำเร็จแล้ว\" with an ORD- reference.",
    `5. Or shop by chat in Thai or English at ${origin}/chat or ${origin}/en/chat . The chat replies in the language of the page.`,
    "",
    "## Store pages",
    "",
    `- [Store home](${origin}/shop)`,
    `- [About this demo store and FAQ](${origin}/shop/about)`,
    `- [English store home](${origin}/en/shop)`,
    `- [English about page and FAQ](${origin}/en/shop/about)`,
    "",
    "## Categories",
    "",
  );

  for (const category of catalogCategories) {
    const copy = categoryCopy[category];
    const count = products.filter((product) => product.category === category).length;
    add(`- [${copy.nameTh} / ${copy.nameEn}](${origin}${collectionPath(category)}): ${count} items. English: ${origin}${collectionPath(category, "en")}`);
  }

  add("", "## Products", "");
  for (const product of products) {
    const copy = categoryCopy[product.category];
    add(
      `- [${product.nameTh} / ${product.nameEn}](${origin}${productPath(product.id)}): ${product.sku}, ${formatThb(product.priceThbSatang)}, ${copy.nameEn}. ${product.descriptionEn} English page: ${origin}${productPath(product.id, "en")}`,
    );
  }

  add("");
  return lines.join("\n");
}
