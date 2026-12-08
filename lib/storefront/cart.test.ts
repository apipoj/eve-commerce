import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cartUnitCount } from "../commerce/cart-count.ts";
import { formatThb } from "../catalog/money.ts";
import * as i18n from "../i18n/locale.ts";

function loadModule(path: string, deps: Record<string, unknown>, globals = {}) {
  const exports: Record<string, unknown> = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(source, { exports, ...globals, require(name: string) {
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  } });
  return exports;
}

test("cart unit count sums quantities across products and supports an empty cart", () => {
  assert.equal(cartUnitCount([]), 0);
  assert.equal(cartUnitCount([{ quantity: 2 }, { quantity: 3 }]), 5);
});

test("add-to-cart returns the cart unit count and revalidates the shop layout only on success", async () => {
  const paths: unknown[][] = [];
  const calls: unknown[][] = [];
  let result: unknown = { ok: true, value: { items: [{ quantity: 2 }, { quantity: 3 }] } };
  const module = loadModule("../../app/shop/actions.ts", {
    "next/cache": { revalidatePath: (...args: unknown[]) => paths.push(args) },
    "@/lib/auth/guest": { getOrSetGuestId: async () => "guest:test" },
    "@/lib/catalog/money": { formatThb },
    "@/lib/commerce/cart-count": { cartUnitCount },
    "@/lib/commerce/app-checkout": { appCheckout: () => ({ addToCart: async (...args: unknown[]) => {
      calls.push(args);
      return result;
    } }) },
  });
  const add = module.addProductToCart as (id: string, quantity?: number) => Promise<{ count?: number }>;
  const added = await add("towel", 2);
  assert.equal(added.count, 5);
  assert.deepEqual(calls, [["guest:test", "towel", 2]]);
  assert.deepEqual(paths, [["/shop", "layout"], ["/en/shop", "layout"], ["/cart"], ["/en/cart"], ["/shop/towel"], ["/en/shop/towel"]]);
  paths.length = 0;
  result = { ok: false, code: "INSUFFICIENT_STOCK", message: "Unavailable" };
  assert.equal(await add("towel"), result);
  assert.deepEqual(paths, []);
});

test("cart badge updates its count and accessible label on events and refreshed server props", () => {
  const target = new EventTarget();
  let state: number | undefined;
  let pathname = "/shop";
  let cursor = 0;
  const effects: Array<{ deps: unknown[]; cleanup?: () => void }> = [];
  let pending: Array<() => void> = [];
  const module = loadModule("../../components/shop/cart-badge.tsx", {
    "react/jsx-runtime": jsxRuntime,
    "@/lib/i18n/locale": i18n,
    react: {
      useState(initial: number) {
        state ??= initial;
        return [state, (value: number) => { state = value; }];
      },
      useEffect(effect: () => (() => void) | void, deps: unknown[]) {
        const index = cursor++;
        const previous = effects[index];
        if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
          pending.push(() => {
            previous?.cleanup?.();
            effects[index] = { deps, cleanup: effect() || undefined };
          });
        }
      },
    },
    "next/link": (props: object) => jsxRuntime.jsx("a", props),
    "next/navigation": { usePathname: () => pathname },
    "lucide-react": { ShoppingCart: () => null },
  }, { window: target });
  const Badge = module.CartBadge as (props: { initialCount: number }) => ReactNode;
  function render(initialCount: number) {
    cursor = 0;
    pending = [];
    Badge({ initialCount });
    pending.forEach((effect) => effect());
    cursor = 0;
    return renderToStaticMarkup(Badge({ initialCount }));
  }
  assert.match(render(0), /aria-label="ตะกร้า"/);
  target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: 5 } }));
  assert.match(render(0), /aria-label="ตะกร้า มี 5 ชิ้น"/);
  assert.match(render(0), />5<\/span>/);
  assert.match(render(8), /aria-label="ตะกร้า มี 8 ชิ้น"/);
  for (const detail of [undefined, {}, { count: -1 }, { count: "9" }, { count: NaN }]) {
    target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail }));
    assert.match(render(8), /aria-label="ตะกร้า มี 8 ชิ้น"/);
  }
  target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: 0 } }));
  const empty = render(8);
  assert.match(empty, /aria-label="ตะกร้า"/);
  assert.doesNotMatch(empty, /tabular-nums/);
  for (const chatPath of ["/chat", "/en/chat"]) {
    pathname = chatPath;
    target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: 1 } }));
    assert.match(render(9), /aria-label="ตะกร้า มี 1 ชิ้น"/);
    target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: 0 } }));
  }
  effects.forEach((effect) => effect.cleanup?.());
  target.dispatchEvent(new CustomEvent("eve-commerce:cart", { detail: { count: 7 } }));
  assert.equal(state, 0);
});

test("PDP adds publish their count, while chat adds request cart reconciliation on success", async () => {
  for (const [path, name, props] of [
    ["../../components/shop/add-to-cart-button.tsx", "AddToCartButton", { productId: "towel", stock: 10 }],
    ["../../components/shop/chat-cards.tsx", "ChatProductCard", { product: { id: "towel", stock: 10, category: "home" } }],
  ] as const) {
    const timeline: string[] = [];
    const target = new EventTarget();
    target.addEventListener("eve-commerce:cart", (event) => {
      timeline.push(`cart:${(event as CustomEvent<{ count: number }>).detail.count}`);
    });
    let result: unknown = { ok: true, count: 5 };
    const Button = () => null;
    const module = loadModule(path, {
      "react/jsx-runtime": jsxRuntime,
      react: { useState: (initial: unknown) => [initial, () => {}] },
      "next/link": () => null,
      "next/navigation": { useRouter: () => ({ refresh: () => timeline.push("refresh") }) },
      "lucide-react": { Check: () => null, Minus: () => null, Plus: () => null, ShoppingCart: () => null },
      "@/components/ui/button": { Button, buttonVariants: () => "" },
      "@/components/shop/demo-stamp": { DemoStamp: () => null },
      "@/components/shop/product-media": { ProductMedia: () => null },
      "@/app/shop/actions": { addProductToCart: async () => result },
      "@/lib/catalog/category-copy": { asCatalogCategory: () => "home", categoryCopy: { home: { nameTh: "ของใช้ในบ้าน" } } },
      "@/lib/catalog/money": { formatThb },
      "@/lib/storefront/error-copy": { cartErrorCopy: () => "Unavailable" },
      "@/lib/storefront/order-reference": { orderReference: () => "" },
      "@/lib/class-names": { cn: (...values: string[]) => values.join(" ") },
      "@/lib/i18n/locale": i18n,
    }, { window: target, CustomEvent });
    const Component = module[name] as (props: unknown) => ReactNode;
    function findAdd(node: ReactNode): (() => Promise<void>) | undefined {
      let click: (() => Promise<void>) | undefined;
      Children.forEach(node, (child) => {
        if (!isValidElement<{ children?: ReactNode; size?: string; onClick?: () => Promise<void> }>(child)) return;
        if (child.type === Button && child.props.size === "store" && child.props.onClick) click = child.props.onClick;
        click ??= findAdd(child.props.children);
      });
      return click;
    }
    const add = findAdd(Component({ ...props, onCartChange: () => timeline.push("reconcile") }));
    assert.ok(add, `${name} must offer add-to-cart`);
    await add();
    assert.deepEqual(timeline, name === "AddToCartButton" ? ["cart:5", "refresh"] : ["reconcile"], name);
    timeline.length = 0;
    result = { ok: false, code: "INSUFFICIENT_STOCK", message: "Unavailable" };
    await add();
    assert.deepEqual(timeline, [], name);
  }
});
