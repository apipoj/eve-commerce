import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import { type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as i18n from "../i18n/locale.ts";
import { chatErrorCopy } from "../storefront/error-copy.ts";
import { orderReference } from "../storefront/order-reference.ts";
import { mergeClientContext, shopperLanguageClientContext } from "./language-context.ts";
import { shopperProductClientContext } from "./product-context.ts";
import {
  latestCartStateFromTools,
  productPresentationFromTools,
  uniqueToolCaptions,
  type ToolPartView,
} from "./tool-cards.ts";

// ECOM-3 plan: chat replies in the page language on every turn, and its links and cards show /en on /en pages.
function load(path: string, deps: Record<string, unknown>, names: string[]) {
  const exports: Record<string, any> = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(`${source}\n${names.map((name) => `exports.${name} = ${name};`).join("\n")}`, { exports, URL, require(name: string) {
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  } });
  return exports;
}
const Link = ({ href, children }: { href: string; children?: ReactNode }) => jsxRuntime.jsx("a", { href, children });
const container = ({ children }: { children?: ReactNode }) => jsxRuntime.jsx("div", { children });
const markdown = load("../../components/shop/chat-markdown.tsx", {
  "react/jsx-runtime": jsxRuntime, react: { Fragment: jsxRuntime.Fragment }, "next/link": { __esModule: true, default: Link },
  "@/lib/i18n/locale": i18n,
}, ["ChatMarkdown"]);
const cards = load("../../components/shop/chat-cards.tsx", {
  "react/jsx-runtime": jsxRuntime, react: { useRef: (value: unknown) => ({ current: value }), useState: (value: unknown) => [value, () => {}] }, "next/link": { __esModule: true, default: Link },
  "next/navigation": { useRouter: () => ({ refresh: () => {} }) },
  "lucide-react": { Check: () => null, Minus: () => null, Plus: () => null, ShoppingCart: () => null },
  "@/components/ui/button": { Button: container, buttonVariants: () => "" },
  "@/components/shop/demo-stamp": { DemoStamp: () => null }, "@/components/shop/product-media": { ProductMedia: () => null },
  "@/app/shop/actions": { addProductToCart: async () => ({ ok: true, count: 1 }) },
  "@/lib/catalog/category-copy": { asCatalogCategory: () => "home", categoryCopy: { home: { nameTh: "ของใช้ในบ้าน", nameEn: "Home" } } },
  "@/lib/storefront/error-copy": { cartErrorCopy: () => "" }, "@/lib/storefront/order-reference": { orderReference },
  "@/lib/class-names": { cn: (...values: unknown[]) => values.filter(Boolean).join(" ") },
  "@/lib/i18n/locale": i18n,
}, ["ChatCartCard", "ChatCartDock", "ChatComparisonCard", "ChatOrderCard", "ChatProductCard", "ChatShortlistCard"]);
const html = (node: ReactNode) => renderToStaticMarkup(node as never);

test("the shopper language context names the page language and tells the agent to reply in it every turn", () => {
  const english = shopperLanguageClientContext("en");
  assert.equal(english.pageLanguage, "en");
  assert.match(english.languageInstruction, /Reply in English on every turn, even when they write in Thai/);
  assert.match(english.languageInstruction, /\/en\/shop\/cotton-bath-towel/);
  const thai = shopperLanguageClientContext("th");
  assert.equal(thai.pageLanguage, "th");
  assert.match(thai.languageInstruction, /ตอบเป็นภาษาไทยทุกครั้ง/);
});

test("every turn carries the page language, next to the viewed product and any context already set", () => {
  const product = shopperProductClientContext({ id: "foam-pillow", nameTh: "หมอนโฟม", nameEn: "Foam pillow" });
  const merged = mergeClientContext({ keep: "yes", pageLanguage: "th" }, "en", product);
  assert.equal(merged.pageLanguage, "en", "the page language wins over a stale value");
  assert.equal(merged.keep, "yes");
  assert.equal(merged.productId, "foam-pillow");
  assert.deepEqual(mergeClientContext(undefined, "th"), shopperLanguageClientContext("th"));
  assert.deepEqual(mergeClientContext("plain text", "en"), shopperLanguageClientContext("en"));
});

test("English chat has no prompt-language toggle and sends the page language through prepareSend", () => {
  let prepare: ((input: Record<string, unknown>) => Record<string, any>) | undefined;
  const Button = ({ children }: { children?: ReactNode }) => jsxRuntime.jsx("button", { children });
  const webChat = load("../../components/shop/web-chat.tsx", {
    "react/jsx-runtime": jsxRuntime,
    "eve/react": { useEveAgent: (options: { prepareSend: typeof prepare }) => {
      prepare = options.prepareSend;
      return { error: undefined, messages: [], newSession: () => {}, resume: async () => {}, send: async () => {}, status: "idle" };
    } },
    react: { useEffect: () => {}, useRef: (value: unknown) => ({ current: value }), useState: (value: unknown) => [value, () => {}] },
    "lucide-react": { RotateCcw: () => null, X: () => null },
    "@/components/ui/button": { Button }, "@/components/ui/input": { Input: (props: { "aria-label"?: string }) => jsxRuntime.jsx("input", { "aria-label": props["aria-label"] }) },
    "@/components/shop/chat-markdown": { ChatMarkdown: () => null },
    "@/components/shop/chat-cards": {
      ChatCartCard: () => null,
      ChatCartDock: () => null,
      ChatComparisonCard: () => null,
      ChatOrderCard: () => null,
      ChatProductCard: () => null,
      ChatShortlistCard: () => null,
    },
    "@/components/shop/demo-stamp": { DemoStamp: () => null },
    "@/lib/storefront/error-copy": { chatErrorCopy },
    "@/lib/class-names": { cn: (...values: unknown[]) => values.filter(Boolean).join(" ") },
    "@/lib/chat/product-context": { shopperProductClientContext },
    "@/lib/chat/language-context": { mergeClientContext },
    "@/lib/i18n/locale": i18n,
    "@/lib/chat/tool-cards": {
      cartsFromTools: () => [],
      latestCartStateFromTools,
      ordersFromTools: () => [],
      productPresentationFromTools,
      uniqueToolCaptions,
    },
  }, ["WebChat"]);
  const english = html(webChat.WebChat({ locale: "en", liveTurnsEnabled: true }));
  assert.ok(!/>TH<|>EN</.test(english), "the in-chat TH/EN toggle is gone");
  assert.ok(english.includes("Do you have a bath towel, and what is the price?"));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(english), "English chat page shows no Thai text");
  assert.equal(prepare!({ message: "สวัสดี" }).clientContext.pageLanguage, "en");
  const thaiPage = html(webChat.WebChat({ locale: "th", liveTurnsEnabled: true }));
  assert.ok(thaiPage.includes("มีผ้าขนหนูในแคตตาล็อกไหม"));
  assert.equal(prepare!({ message: "hello" }).clientContext.pageLanguage, "th");
  // PRODUCT.md recorder selector: the input label is "Message" on both pages.
  assert.ok(thaiPage.includes('aria-label="Message"'));
  assert.ok(english.includes('aria-label="Message"'));
});

test("tool captions read in English on English pages and stay Thai otherwise", () => {
  const parts: ToolPartView[] = [
    { type: "tool", name: "catalog-search", state: "complete" },
    { type: "tool", name: "cart-add", state: "streaming" },
  ];
  assert.deepEqual(uniqueToolCaptions(parts, "en"), ["Searched the catalog", "Adding to cart"]);
  assert.deepEqual(uniqueToolCaptions(parts), ["ค้นแคตตาล็อก", "กำลังใส่ตะกร้า"]);
});

test("chat error messages are English on English pages", () => {
  assert.notEqual(chatErrorCopy("unconfigured", "en"), chatErrorCopy("unconfigured"));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(chatErrorCopy("unconfigured", "en")));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(chatErrorCopy(new Error("boom"), "en")));
});

test("links in English chat replies open /en pages, including full addresses, and leave other paths alone", () => {
  const out = html(markdown.ChatMarkdown({ locale: "en", text: "See [the towel](/shop/cotton-bath-towel) or http://127.0.0.1:3000/pay/tok123 and [catalog](/api/catalog)." }));
  assert.ok(out.includes('href="/en/shop/cotton-bath-towel"'));
  assert.ok(out.includes('href="/en/pay/tok123"'));
  assert.ok(out.includes(">http://127.0.0.1:3000/en/pay/tok123<"), "a bare address shows the English address too");
  assert.ok(out.includes('href="/api/catalog"'));
  const thai = html(markdown.ChatMarkdown({ text: "ดู [ผ้าขนหนู](/shop/cotton-bath-towel)" }));
  assert.ok(thai.includes('href="/shop/cotton-bath-towel"'));
});

test("English chat cards use English names, labels and /en links", () => {
  const cart = { items: [{ productId: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel", quantity: 2, lineTotalThb: "฿398.00" }], subtotalThb: "฿398.00" };
  const cartHtml = html(cards.ChatCartCard({ cart, locale: "en" }));
  assert.ok(cartHtml.includes("Your cart") && cartHtml.includes("Cotton bath towel") && cartHtml.includes("฿398.00"));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(cartHtml));
  const order = { orderId: "ord_123456", status: "new", totalThb: "฿398.00", paymentUrl: "http://127.0.0.1:3000/pay/tok123" };
  const orderHtml = html(cards.ChatOrderCard({ order, locale: "en" }));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(orderHtml), orderHtml);
  assert.ok(orderHtml.includes('href="/en/pay/tok123"') || orderHtml.includes("/en/pay/tok123"), orderHtml);
  assert.ok(orderHtml.includes("฿398.00"));

  const compared = [
    { id: "cotton-bath-towel", sku: "HG-001", category: "home", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel", priceThb: "฿199.00", priceThbSatang: 19900, descriptionTh: "ผ้าขนหนูฝ้าย", descriptionEn: "Soft cotton towel.", stock: 42 },
    { id: "cotton-bed-sheet", sku: "HG-002", category: "home", nameTh: "ผ้าปูที่นอนฝ้าย", nameEn: "Cotton bed sheet", priceThb: "฿690.00", priceThbSatang: 69000, descriptionTh: "ผ้าปูที่นอนฝ้าย", descriptionEn: "Breathable cotton sheet.", stock: 18 },
  ];
  const compareHtml = html(cards.ChatComparisonCard({ products: compared, locale: "en", cart }));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(compareHtml), compareHtml);
  assert.ok(compareHtml.includes("Compare options (2)") && compareHtml.includes("Cotton bath towel") && compareHtml.includes("2 in cart") && compareHtml.includes('href="/en/cart"'));

  const shortlistHtml = html(cards.ChatShortlistCard({ products: compared, locale: "en", cart }));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(shortlistHtml), shortlistHtml);
  assert.ok(shortlistHtml.includes("Catalog shortlist (2)") && shortlistHtml.includes('href="/en/shop/cotton-bath-towel"'));

  const dockHtml = html(cards.ChatCartDock({ cart, locale: "en" }));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(dockHtml), dockHtml);
  assert.ok(dockHtml.includes("Cart: 2 items") && dockHtml.includes('href="/en/cart"'));
});
