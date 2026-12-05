import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { z } from "zod";
import { auditChangeSummary, auditTargetLabel } from "./audit-copy.ts";
import { ownerToolLabel, ownerToolLabels } from "./approval-copy.ts";
import { ownerLanguageClientContext } from "../chat/language-context.ts";
import { tr } from "../i18n/locale.ts";
import { formatThb } from "../catalog/money.ts";
import { formatShopDateTimeFor } from "../commerce/shop-time.ts";

function source(path: string) {
  return ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
}
function run(code: string, exports: object, deps: Record<string, unknown>) {
  runInNewContext(code, { exports, require(name: string) { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
}
const container = ({ children }: { children?: ReactNode; }) => jsxRuntime.jsx("div", { children });

test("audit targets name products, discount products and order references, including declined writes", () => {
  const product = { nameTh: "ผ้าฝ้าย" };
  const action = { targetType: "product", targetId: "cotton", before: product, input: {} };
  assert.equal(auditTargetLabel(action), "ผ้าฝ้าย");
  assert.equal(auditTargetLabel({ ...action, before: [product, { nameTh: "หมอน" }] }), "ผ้าฝ้าย, หมอน");
  assert.equal(auditTargetLabel({ ...action, targetType: "order", targetId: "ord_123456", before: {} }), "ออเดอร์ ORD-123456");
  for (const toolInput of [{ expected: product }, { expectedProducts: [product] }]) {
    assert.equal(auditTargetLabel({ ...action, before: {}, input: { toolInput } }), "ผ้าฝ้าย");
  }
  assert.equal(auditTargetLabel({ ...action, before: {}, input: { toolInput: { orderId: "ord_abcdef" } } }), "ออเดอร์ ORD-ABCDEF");
});

test("recent actions display their target and reserve success colour for applied writes", async () => {
  const exports: { default?: () => Promise<ReactNode>; } = {};
  const snapshot = (nameTh: string, stock: number, priceThb = 199) => ({
    id: "item", nameTh, nameEn: nameTh, descriptionTh: "รายละเอียด", descriptionEn: "Description", priceThb, compareAtPriceThb: null, stock,
  });
  const recentActions = ["applied", "declined", "failed", "unknown"].map((status, i) => ({
    id: String(i), tool: "owner-set-stock", targetType: "product", targetId: `product-${i}`,
    before: snapshot(`สินค้าทดลอง ${i}`, 4), after: snapshot(`สินค้าทดลอง ${i}`, 10),
    input: {}, status, createdAt: new Date("2026-12-04T10:00:00Z"),
  }));
  run(source("../../app/admin/(owner)/page.tsx"), exports, {
    "react/jsx-runtime": jsxRuntime,
    "lucide-react": { Banknote: () => null, Package: () => null, AlertTriangle: () => null, ClipboardList: () => null },
    "@/components/admin/admin-workspace": { AdminWorkspace: container },
    "@/lib/admin/dashboard": { createDashboard: () => ({ overview: async () => ({ sales: { revenueThb: 0, paidCount: 0, averageOrderThb: 0, ordersByStatus: {} }, lowStock: [], topProducts: [], recentActions }) }) },
    "@/lib/admin/authz": { requirePageOwner: async () => ({ userId: "owner" }) },
    "@/lib/db": { db: {} }, "@/lib/catalog/money": { formatThb },
    "@/lib/commerce/shop-time": { formatShopDateTimeFor },
    "@/lib/i18n/locale": { tr }, "@/lib/i18n/server": { getLocale: async () => "th" },
    "@/lib/environment/gateway": { liveGatewayConfigured: () => false },
    "@/lib/admin/approval-copy": { ownerToolLabel, ownerToolLabels }, "@/lib/admin/audit-copy": { auditChangeSummary, auditTargetLabel },
  });
  const html = renderToStaticMarkup(await exports.default!());
  const rows = html.split("<li ").slice(1);
  assert.equal(rows.length, 4);
  rows.forEach((row, i) => {
    assert.ok(row.includes(`สินค้าทดลอง ${i}`));
    assert.ok(row.includes("จาก 4 ชิ้น เป็น 10 ชิ้น"));
    assert.equal(row.includes("text-success"), i === 0);
    assert.ok(row.includes(i === 0 ? "บันทึกแล้ว" : "ไม่ได้บันทึก"));
  });
});

test("owner chat has no TH/EN toggle and sends the admin page language with every message and approval", async () => {
  const states: unknown[] = [];
  let cursor = 0;
  const calls: Array<{ text: unknown; options: { clientContext: { pageLanguage: string; languageInstruction: string; }; }; }> = [];
  const approvals: Array<{ answers: unknown; options: { clientContext: { pageLanguage: string; languageInstruction: string; }; }; }> = [];
  const Button = container;
  const exports: { Chat?: (props: unknown) => ReactNode; } = {};
  run(`${source("../../components/admin/owner-chat.tsx")}\nexports.Chat = OwnerChatSession;`, exports, {
    "react/jsx-runtime": jsxRuntime,
    react: {
      useState(initial: unknown) {
        const index = cursor++;
        if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
        return [states[index], (value: unknown) => { states[index] = value; }];
      },
      useEffect: () => {}, useRef: () => ({ current: null }),
    },
    "eve/react": { useEveAgent: () => ({ status: "idle", messages: [], view: {}, send: async (text: unknown, options: never) => { calls.push({ text, options }); }, respond: async (answers: unknown, options: never) => { approvals.push({ answers, options }); } }) },
    "eve/events": { interactions: () => [{ interactionId: "question", status: "open", request: { kind: "question", prompt: "ยืนยันหรือไม่", options: [{ id: "yes", label: "ใช่" }] } }] },
    "next/navigation": { useRouter: () => ({ refresh: () => {} }) }, zod: { z },
    "@/components/ui/button": { Button }, "@/components/ui/input": { Input: container },
    "@/components/ui/skeleton": { Skeleton: container },
    "@/components/shop/chat-markdown": { ChatMarkdown: container },
    "./approval-card": { OwnerApprovalCard: container }, "./sign-out": { OWNER_CHAT_STORAGE_PREFIX: "owner:" },
    "@/lib/class-names": { cn: (...values: string[]) => values.join(" ") },
    "@/lib/chat/language-context": { ownerLanguageClientContext },
  });
  type Clickable = { children?: ReactNode; onClick?: () => unknown; };
  function buttons(node: ReactNode): Clickable[] {
    const found: Clickable[] = [];
    Children.forEach(node, (child) => {
      if (!isValidElement<Clickable>(child)) return;
      if (child.type === Button) found.push(child.props);
      found.push(...buttons(child.props.children));
    });
    return found;
  }
  function render(locale: "th" | "en") { cursor = 0; return buttons(exports.Chat!({ storageKey: "test-owner", liveTurnsEnabled: true, locale })); }
  for (const [locale, prompt, answer, instruction] of [
    ["th", "สินค้าตัวไหนใกล้หมด", "ใช่", /ตอบเป็นภาษาไทยทุกครั้ง/],
    ["en", "Which products are low in stock?", "ใช่", /Reply in English on every turn/],
  ] as const) {
    const all = render(locale).map((b) => b.children);
    assert.ok(!all.includes("TH") && !all.includes("EN"), "the chat header must not offer its own language toggle");
    await render(locale).find((b) => b.children === prompt)!.onClick!();
    await new Promise<void>((resolve) => setImmediate(resolve));
    await render(locale).find((b) => b.children === answer)!.onClick!();
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(calls.at(-1)!.text, prompt);
    for (const context of [calls.at(-1)!.options.clientContext, approvals.at(-1)!.options.clientContext]) {
      assert.equal(context.pageLanguage, locale);
      assert.match(context.languageInstruction, instruction);
    }
  }
});

test("auditChangeSummary shows price, stock and order status changes", () => {
  const product = {
    id: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel",
    descriptionTh: "ผืน", descriptionEn: "Towel", priceThb: 199, compareAtPriceThb: null, stock: 42,
  };
  assert.equal(
    auditChangeSummary({ before: product, after: { ...product, priceThb: 179, compareAtPriceThb: 199 } }),
    `${product.nameTh} จาก ${formatThb(19900)} เป็น ${formatThb(17900)}`,
  );
  assert.equal(auditChangeSummary({ before: { status: "paid" }, after: { status: "fulfilled" } }), "จาก ชำระแล้ว เป็น จัดส่งแล้ว (ทดลอง)");
  assert.equal(auditChangeSummary({ before: {}, after: {} }), null);
});

test("English admin copy names products, orders and changes in English", () => {
  const product = { nameTh: "ผ้าฝ้าย", nameEn: "Cotton towel" };
  const action = { targetType: "product", targetId: "cotton", before: product, input: {} };
  assert.equal(auditTargetLabel(action, "en"), "Cotton towel");
  assert.equal(auditTargetLabel({ ...action, targetType: "order", targetId: "ord_123456", before: {} }, "en"), "Order ORD-123456");
  const full = {
    id: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel",
    descriptionTh: "ผืน", descriptionEn: "Towel", priceThb: 199, compareAtPriceThb: null, stock: 42,
  };
  assert.equal(
    auditChangeSummary({ before: full, after: { ...full, priceThb: 179 } }, "en"),
    `Cotton bath towel: price ${formatThb(19900)} to ${formatThb(17900)}`,
  );
  assert.equal(auditChangeSummary({ before: { status: "paid" }, after: { status: "fulfilled" } }, "en"), "From Paid to Fulfilled (demo)");
  assert.equal(ownerToolLabel("owner-set-price", "en"), "Change price");
  assert.equal(ownerToolLabel("owner-set-price", "th"), "เปลี่ยนราคา");
});

test("admin error screen follows the admin language, with no Thai on the English screen", () => {
  const exports: { default?: (props: { reset: () => void }) => ReactNode; } = {};
  let current: "th" | "en" = "th";
  run(source("../../app/admin/(owner)/error.tsx"), exports, {
    "react/jsx-runtime": jsxRuntime,
    "@/components/ui/button": { Button: container },
    "@/components/admin/admin-locale": { useAdminLocale: () => current },
    "@/lib/i18n/locale": { tr },
  });
  current = "en";
  const english = renderToStaticMarkup(exports.default!({ reset: () => {} }));
  assert.ok(english.includes("Store data is unavailable") && english.includes("Try again"));
  assert.ok(!/[฀-฾เ-๿]/.test(english), english);
  current = "th";
  const thai = renderToStaticMarkup(exports.default!({ reset: () => {} }));
  assert.ok(thai.includes("อ่านข้อมูลร้านไม่ได้") && thai.includes("ลองอีกครั้ง"));
});
