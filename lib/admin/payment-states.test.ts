import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { formatThb } from "../catalog/money.ts";
import { formatShopDateTimeFor } from "../commerce/shop-time.ts";
import * as i18n from "../i18n/locale.ts";
import { orderReference } from "../storefront/order-reference.ts";

async function paymentHtml(status: "new" | "fulfilled" | "cancelled") {
  const now = new Date("2026-12-04T10:00:00Z");
  const order = {
    id: "ord_fake-test-order", status, totalThbSatang: 10000,
    createdAt: now, paidAt: status === "fulfilled" ? now : null,
    fulfilledAt: status === "fulfilled" ? now : null, cancelledAt: status === "cancelled" ? now : null,
    deliveryAddress: "123 Fake Street Bangkok", items: [{ id: "fake-item", nameTh: "สินค้าทดลอง", nameEn: "Fake product", quantity: 1, lineTotalThbSatang: 10000 }],
  };
  const source = ts.transpileModule(readFileSync(new URL("../../app/pay/[token]/page.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const exports: { default?: (props: unknown) => Promise<ReactNode>; } = {};
  const container = ({ children }: { children?: ReactNode; }) => jsxRuntime.jsx("div", { children });
  const deps: Record<string, unknown> = {
    "react/jsx-runtime": jsxRuntime, "next/link": { __esModule: true, default: container },
    "lucide-react": { ArrowLeft: () => null, Check: () => null, MessageSquare: () => null },
    "@/components/shop/checkout-steps": { CheckoutSteps: () => null },
    "@/components/shop/demo-stamp": { DemoStamp: () => jsxRuntime.jsx("span", { children: "DEMO" }) },
    "@/components/ui/button": { Button: container, buttonVariants: () => "" },
    "@/lib/catalog/money": { formatThb },
    "@/lib/commerce/app-checkout": { appCheckout: () => ({ readOrderByPaymentToken: async () => ({ ok: true, value: order }) }) },
    "@/lib/commerce/shop-time": { formatShopDateTimeFor },
    "@/lib/i18n/locale": i18n, "@/lib/i18n/server": { getLocale: async () => "th" },
    "@/lib/storefront/error-copy": {},
    "@/lib/storefront/order-reference": { orderReference },
    "@/lib/class-names": { cn: (...values: unknown[]) => values.filter(Boolean).join(" ") },
    "../actions": { markDemoPaymentPaid: () => assert.fail("render must not mark orders paid") },
  };
  runInNewContext(source, { exports, require: (name: string) => { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
  return renderToStaticMarkup(await exports.default!({ params: Promise.resolve({ token: "fake-token" }) }));
}
test("fulfilled payment page shows paid and demo shipped with no payment action", async () => {
  const html = await paymentHtml("fulfilled");
  assert.ok(html.includes("ชำระเงินทดลองสำเร็จแล้ว"));
  assert.ok(html.includes("จัดส่งแล้ว (ทดลอง)"));
  assert.ok(!html.includes("Pay (demo)"));
});
test("cancelled payment page shows cancellation with no payment action", async () => {
  const html = await paymentHtml("cancelled");
  assert.ok(html.includes("ยกเลิกออเดอร์แล้ว"));
  assert.ok(!html.includes("Pay (demo)"));
});
test("new orders retain the existing mock payment button", async () => {
  assert.ok((await paymentHtml("new")).includes("Pay (demo)"));
});
