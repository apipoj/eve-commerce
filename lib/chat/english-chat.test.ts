import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as i18n from "../i18n/locale.ts";
import { cartErrorCopy, chatErrorCopy } from "../storefront/error-copy.ts";
import { cartUnitCount } from "../commerce/cart-count.ts";
import { formatThb } from "../catalog/money.ts";
import { orderReference } from "../storefront/order-reference.ts";
import { mergeClientContext, shopperLanguageClientContext } from "./language-context.ts";
import { shopperProductClientContext } from "./product-context.ts";
import * as toolCards from "./tool-cards.ts";
import { uniqueToolCaptions, type ToolPartView } from "./tool-cards.ts";

// ECOM-3 plan: chat replies in the page language on every turn, and its links and cards show /en on /en pages.
function load(path: string, deps: Record<string, unknown>, names: string[], globals = {}) {
  const exports: Record<string, any> = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(`${source}\n${names.map((name) => `exports.${name} = ${name};`).join("\n")}`, { ...globals, exports, URL, require(name: string) {
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  } });
  return exports;
}
const Link = ({ href, children }: { href: string; children?: ReactNode }) => jsxRuntime.jsx("a", { href, children });
const Button = ({ children, disabled }: { children?: ReactNode; disabled?: boolean }) => jsxRuntime.jsx("button", { children, disabled });
const staticHooks = {
  useCallback: (callback: unknown) => callback,
  useEffect: (_effect: () => void, _deps: readonly unknown[]) => {},
  useRef: (value: unknown) => ({ current: value }),
  useState: (value: unknown) => [typeof value === "function" ? value() : value, () => {}],
};
const markdown = load("../../components/shop/chat-markdown.tsx", {
  "react/jsx-runtime": jsxRuntime, react: { Fragment: jsxRuntime.Fragment }, "next/link": { __esModule: true, default: Link },
  "@/lib/i18n/locale": i18n,
}, ["ChatMarkdown"]);
function loadCards(react: unknown, addProductToCart = async (): Promise<unknown> => ({ ok: true, count: 1 })) {
  return load("../../components/shop/chat-cards.tsx", {
    "react/jsx-runtime": jsxRuntime, react, "next/link": { __esModule: true, default: Link },
    "lucide-react": { Check: () => null, Minus: () => null, Plus: () => null, ShoppingCart: () => null },
    "@/components/ui/button": { Button, buttonVariants: () => "" },
    "@/components/shop/demo-stamp": { DemoStamp: () => null }, "@/components/shop/product-media": { ProductMedia: () => null },
    "@/app/shop/actions": { addProductToCart },
    "@/lib/catalog/category-copy": { asCatalogCategory: () => "home", categoryCopy: { home: { nameTh: "ของใช้ในบ้าน", nameEn: "Home" } } },
    "@/lib/catalog/money": { formatThb },
    "@/lib/storefront/error-copy": { cartErrorCopy }, "@/lib/storefront/order-reference": { orderReference },
    "@/lib/class-names": { cn: (...values: unknown[]) => values.filter(Boolean).join(" ") },
    "@/lib/i18n/locale": i18n,
  }, ["ChatCartCard", "ChatCartDock", "ChatComparisonCard", "ChatOrderCard", "ChatProductCard", "ChatShortlistCard"], {
    requestAnimationFrame: (callback: () => void) => callback(),
  });
}
const cards = loadCards(staticHooks);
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

type PrepareSend = (input: Record<string, unknown>) => Record<string, any>;

function loadWebChat({
  react = staticHooks,
  readGuestCart = async (): Promise<unknown> => null,
  getView = (): readonly object[] => [],
  getMessages = (): readonly object[] => [],
  capturePrepare = (_prepare: PrepareSend) => {},
  dispatchEvent = (_event: CustomEvent<{ count: number }>) => {},
} = {}) {
  return load("../../components/shop/web-chat.tsx", {
    "react/jsx-runtime": jsxRuntime,
    "eve/react": { useEveAgent: (options: { prepareSend: PrepareSend }) => {
      capturePrepare(options.prepareSend);
      return { error: undefined, messages: getMessages(), newSession: () => {}, resume: async () => {}, send: async () => {}, status: "idle", view: getView() };
    } },
    "eve/events": { calls: (view: readonly object[]) => view },
    react,
    "lucide-react": { RotateCcw: () => null, X: () => null },
    "@/components/ui/button": { Button }, "@/components/ui/input": { Input: (props: { "aria-label"?: string }) => jsxRuntime.jsx("input", { "aria-label": props["aria-label"] }) },
    "@/components/shop/chat-markdown": { ChatMarkdown: () => null },
    "@/components/shop/chat-cards": cards,
    "@/components/shop/demo-stamp": { DemoStamp: () => null },
    "@/app/shop/actions": { readGuestCart },
    "@/lib/commerce/cart-count": { cartUnitCount },
    "@/lib/storefront/error-copy": { chatErrorCopy },
    "@/lib/class-names": { cn: (...values: unknown[]) => values.filter(Boolean).join(" ") },
    "@/lib/chat/product-context": { shopperProductClientContext },
    "@/lib/chat/language-context": { mergeClientContext },
    "@/lib/i18n/locale": i18n,
    "@/lib/chat/tool-cards": toolCards,
  }, ["WebChat"], { window: { dispatchEvent }, CustomEvent });
}

test("English chat has no prompt-language toggle and sends the page language through prepareSend", () => {
  let prepare: PrepareSend | undefined;
  const webChat = loadWebChat({ capturePrepare: (value) => { prepare = value; } });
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

function componentHooks() {
  let cursor = 0;
  const slots: unknown[] = [];
  const pendingEffects: (() => void)[] = [];
  const react = {
    useState(initial: unknown) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], (value: unknown) => { slots[index] = value; }];
    },
    useRef(initial: unknown) {
      return react.useState(() => ({ current: initial }))[0] as { current: unknown };
    },
    useCallback(callback: unknown) {
      return react.useRef(callback).current;
    },
    useEffect(effect: () => void, deps: readonly unknown[]) {
      const index = cursor++;
      const previous = slots[index] as readonly unknown[] | undefined;
      if (!previous || deps.some((value, i) => !Object.is(value, previous[i]))) {
        slots[index] = deps;
        pendingEffects.push(effect);
      }
    },
  };
  return {
    react,
    render(component: () => ReactNode) {
      cursor = 0;
      const element = component();
      pendingEffects.splice(0).forEach((effect) => effect());
      return element;
    },
  };
}

function findElement<Props>(node: ReactNode, predicate: (element: { type: unknown; props: Props }) => boolean): Props | undefined {
  let match: Props | undefined;
  Children.forEach(node, (child) => {
    if (match || !isValidElement<Props & { children?: ReactNode }>(child)) return;
    match = predicate(child) ? child.props : findElement(child.props.children, predicate);
  });
  return match;
}

const towel = {
  id: "towel", sku: "HG-001", category: "home", nameTh: "ผ้าขนหนู", nameEn: "Bath towel",
  priceThb: "฿100.00", stock: 5,
};
function towelCart(quantity: number) {
  const total = `฿${100 * quantity}.00`;
  return {
    items: quantity > 0 ? [{ productId: towel.id, nameTh: towel.nameTh, nameEn: towel.nameEn, quantity, lineTotalThb: total }] : [],
    subtotalThb: total,
  };
}
const nextTick = () => new Promise<void>((resolve) => setImmediate(resolve));

function webCartHarness() {
  const { react, render } = componentHooks();
  const counts: number[] = [];
  const reads: Array<{ resolve: (cart: unknown) => void; reject: (error: Error) => void }> = [];
  const getMessages = () => [{ id: "product", role: "assistant", parts: [
    { type: "tool", name: "catalog-get", state: "completed", output: { product: towel } },
  ] }];
  let view: readonly object[] = [];
  const { WebChat } = loadWebChat({
    react,
    getMessages,
    getView: () => view,
    readGuestCart: () => new Promise<unknown>((resolve, reject) => reads.push({ resolve, reject })),
    dispatchEvent: (event) => counts.push(event.detail.count),
  });
  const renderChat = (initialCart?: unknown) => render(() => WebChat({ locale: "en", liveTurnsEnabled: true, initialCart }));
  return { counts, reads, renderChat, updateCalls: (calls: readonly object[]) => { view = calls; renderChat(); } };
}

test("a distinct cart-tool call reconciles even when its output repeats an earlier cart", async () => {
  const { counts, reads, renderChat, updateCalls } = webCartHarness();
  const first = { callId: "set-1", name: "cart-set", state: "completed", output: towelCart(1) };
  updateCalls([first]);
  reads[0]!.resolve(towelCart(1));
  await nextTick();
  const chat = renderChat();
  assert.match(html(chat), /Cart: 1 item/);
  const oldRead = { callId: "get-before-add", name: "cart-get", state: "completed", output: towelCart(1) };
  updateCalls([first, oldRead]);
  const productCard = findElement(chat, (element) => element.type === cards.ChatProductCard);
  assert.ok(productCard);
  const add = findElement<{ children: ReactNode; onClick: () => Promise<void> }>(
    cards.ChatProductCard(productCard), (element) => element.type === Button && element.props.children === "Add to cart",
  );
  assert.ok(add);
  await add.onClick();
  reads[2]!.resolve(towelCart(2));
  reads[1]!.resolve(towelCart(1));
  await nextTick();
  assert.match(html(renderChat()), /Cart: 2 items/);

  const again = { ...first, callId: "set-1-again" };
  updateCalls([first, oldRead, again]);
  reads[3]!.resolve(towelCart(1));
  await nextTick();
  updateCalls([first, oldRead, again]);
  assert.equal(reads.length, 4);
  assert.match(html(renderChat(towelCart(2))), /Cart: 1 item/);
  assert.deepEqual(counts, [1, 2, 1]);
});

test("a late read cannot replace the cart reconciled after a parallel mutation", async () => {
  const { counts, reads, renderChat, updateCalls } = webCartHarness();
  const mutation = { callId: "set", name: "cart-set", state: "running", output: towelCart(2) };
  const oldRead = { callId: "get", name: "cart-get", state: "completed", output: towelCart(1) };
  const malformed = { callId: "malformed", name: "cart-clear", state: "completed", output: { ...towelCart(0), items: [{}] } };
  updateCalls([mutation, malformed]);
  assert.equal(reads.length, 0);
  updateCalls([mutation, oldRead, malformed]);
  assert.equal(reads.length, 1);
  updateCalls([{ ...mutation, state: "completed" }, oldRead, malformed]);
  assert.equal(reads.length, 2);
  reads[1]!.resolve(towelCart(2));
  reads[0]!.resolve(towelCart(1));
  await nextTick();
  assert.match(html(renderChat()), /Cart: 2 items/);
  assert.deepEqual(counts, [2]);

  updateCalls([oldRead, { ...oldRead, callId: "new-get" }]);
  reads[2]!.reject(new Error("connection lost"));
  await nextTick();
  const chat = renderChat();
  assert.match(html(chat), /Could not refresh your cart/);
  assert.match(html(chat), /Cart: 2 items/);
  const retry = findElement<{ children: ReactNode; onClick: () => void }>(
    chat, (element) => element.type === Button && element.props.children === "Retry",
  );
  assert.ok(retry);
  retry.onClick();
  reads[3]!.resolve(towelCart(0));
  await nextTick();
  assert.doesNotMatch(html(renderChat()), /Cart: 2 items|Could not refresh/);
  assert.deepEqual(counts, [2, 0]);
});

test("chat card buttons recover from a rejected cart action in Thai and English", async () => {
  for (const locale of ["en", "th"] as const) {
    for (const name of ["ChatProductCard", "ChatComparisonCard", "ChatShortlistCard"]) {
      const { react, render } = componentHooks();
      let reject!: (error: Error) => void;
      const cards = loadCards(react, () => new Promise((_resolve, fail) => { reject = fail; }));
      const card = () => render(() => cards[name]!({ product: towel, products: [towel], locale }));
      const addButton = (node: ReactNode) => findElement<{ children: ReactNode; disabled: boolean; onClick: () => void }>(
        node, (element) => element.type === Button && html(element.props.children)
          .match(/เพิ่มลงตะกร้า|กำลังใส่|Add to cart|Adding/iu) !== null,
      );
      const add = addButton(card());
      assert.ok(add && !add.disabled, name);
      add.onClick();
      assert.equal(addButton(card())?.disabled, true, name);
      reject(new Error("database timeout"));
      await nextTick();
      const recovered = card();
      assert.equal(addButton(recovered)?.disabled, false, name);
      assert.ok(html(recovered).includes(cartErrorCopy("CART_UPDATE_FAILED", locale)), name);
    }
  }
});
