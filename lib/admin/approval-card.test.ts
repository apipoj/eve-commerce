import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Interaction } from "eve/events";
import { approvalChanges, approvalDiffDetails, ownerApprovalPrompt, ownerToolLabel, ownerToolLabels } from "./approval-copy.ts";

type Card = (props: {
  interaction: Interaction;
  disabled: boolean;
  onRespond: (optionId: string) => void;
  locale?: "th" | "en";
  callState?: "requested" | "approval" | "running" | "blocked" | "completed" | "failed" | "rejected" | "cancelled";
  callOutput?: unknown;
  callError?: unknown;
  submitting?: boolean;
}) => ReactNode;
const source = ts.transpileModule(readFileSync(new URL("../../components/admin/approval-card.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const Button = ({ children, disabled, onClick }: { children?: ReactNode; disabled?: boolean; onClick?: () => void; }) => jsxRuntime.jsx("button", { children, disabled, onClick });
const deps: Record<string, unknown> = {
  "react/jsx-runtime": jsxRuntime,
  "@/components/ui/button": { Button },
  "@/lib/admin/approval-copy": { approvalChanges, approvalDiffDetails, ownerApprovalPrompt, ownerToolLabel, ownerToolLabels },
};
const exports: { OwnerApprovalCard?: Card; } = {};
runInNewContext(source, { exports, require: (name: string) => { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
const Card = exports.OwnerApprovalCard!;
const interaction: Interaction = {
  interactionId: "approval-test", turnId: "turn-test", stepIndex: 0, status: "open",
  request: { kind: "approval", prompt: "เปลี่ยนราคาสินค้าทดลองหรือไม่? / Change demo price?", options: [{ id: "approve", label: "Approve", style: "primary" }, { id: "custom-deny", label: "Deny" }] },
  call: {
    callId: "call-test", name: "owner-set-price", input: {
      productId: "demo", priceThb: 90,
      expected: { id: "demo", nameTh: "สินค้าทดลอง", nameEn: "Fake product", descriptionTh: "ข้อมูลทดลอง", descriptionEn: "Fake copy", priceThb: 100, compareAtPriceThb: null, stock: 5 },
    }
  },
};
function buttons(node: ReactNode): Array<{ disabled: boolean; onClick: () => void; }> {
  const result: Array<{ disabled: boolean; onClick: () => void; }> = [];
  Children.forEach(node, (child) => {
    if (!isValidElement<{ children?: ReactNode; disabled: boolean; onClick: () => void; }>(child)) return;
    if (child.type === Button) result.push(child.props);
    result.push(...buttons(child.props.children));
  });
  return result;
}
test("approval card shows before/after and returns the actual option IDs", () => {
  const answered: string[] = [];
  const node = Card({ interaction, disabled: false, onRespond: (id) => answered.push(id) });
  const html = renderToStaticMarkup(node);
  for (const text of ["ก่อน", "หลัง", "฿100", "฿90", "อนุมัติ", "ไม่อนุมัติ"]) assert.ok(html.includes(text));
  buttons(node).forEach((button) => button.onClick());
  assert.deepEqual(answered, ["approve", "custom-deny"]);
});
test("approval decisions are disabled during resume", () => {
  const node = Card({ interaction, disabled: true, onRespond: () => assert.fail() });
  assert.equal(buttons(node).length, 2);
  assert.ok(buttons(node).every((button) => button.disabled));
});
test("settled approvals show accepted, declined or cancelled with no decision buttons", () => {
  for (const [outcome, copy] of [["accepted", "อนุมัติแล้ว"], ["declined", "ไม่อนุมัติ"], ["withdrawn", "ยกเลิกแล้ว"], ["interrupted", "ยกเลิกแล้ว"]] as const) {
    const node = Card({ interaction: { ...interaction, status: "settled", outcome }, disabled: false, onRespond: () => assert.fail() });
    assert.ok(renderToStaticMarkup(node).includes(copy));
    assert.equal(buttons(node).length, 0);
  }
});

test("an accepted approval without execution evidence does not show a saved receipt", () => {
  for (const callState of [undefined, "completed"] as const) {
    const html = renderToStaticMarkup(Card({
      interaction: { ...interaction, status: "settled", outcome: "accepted" },
      callState,
      locale: "en",
      disabled: true,
      onRespond: () => assert.fail(),
    }));
    assert.match(html, /Approval recorded\. Store confirmation is unavailable/);
    assert.doesNotMatch(html, /Saved to store|฿90|<button/);
  }
});

test("a completed call that did not apply the change shows failure", () => {
  for (const callOutput of [{ applied: false }, { applied: true, error: "write failed" }]) {
    const html = renderToStaticMarkup(Card({
      interaction: { ...interaction, status: "settled", outcome: "accepted" },
      callState: "completed",
      callOutput,
      locale: "en",
      disabled: true,
      onRespond: () => assert.fail(),
    }));
    assert.match(html, /Could not confirm the store save/);
    assert.doesNotMatch(html, /Saved to store|฿90|<button/);
  }
});

test("English approval card shows the English prompt, labels and product name, and still returns the real option IDs", () => {
  const answered: string[] = [];
  const node = Card({ interaction, disabled: false, onRespond: (id) => answered.push(id), locale: "en" });
  const html = renderToStaticMarkup(node);
  for (const text of ["Before", "After", "฿100", "฿90", "Approve", "Do not approve", "Fake product", "Change price: Fake product from ฿100.00 to ฿90.00"]) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(!html.includes("ก่อน") && !html.includes("อนุมัติ") && !html.includes("สินค้าทดลอง"));
  buttons(node).forEach((button) => button.onClick());
  assert.deepEqual(answered, ["approve", "custom-deny"]);
  const settled = renderToStaticMarkup(Card({ interaction: { ...interaction, status: "settled", outcome: "accepted" }, disabled: false, onRespond: () => assert.fail(), locale: "en" }));
  assert.ok(settled.includes("Approved"));
});

test("approval card distinguishes pending, applying, authoritative receipt, and failed states", () => {
  const pendingHtml = renderToStaticMarkup(Card({ interaction, disabled: false, onRespond: () => {}, locale: "en" }));
  assert.ok(pendingHtml.includes("Pending approval") && pendingHtml.includes("Price") && pendingHtml.includes("-฿10.00 (-10%)"));

  const applyingHtml = renderToStaticMarkup(Card({
    interaction: { ...interaction, status: "settled", outcome: "accepted" },
    disabled: true,
    onRespond: () => assert.fail(),
    locale: "en",
    callState: "running",
    submitting: true,
  }));
  assert.ok(applyingHtml.includes("Applying...") && !applyingHtml.includes("Saved to store"));

  const receiptHtml = renderToStaticMarkup(Card({
    interaction: { ...interaction, status: "settled", outcome: "accepted" },
    disabled: true,
    onRespond: () => assert.fail(),
    locale: "en",
    callState: "completed",
    callOutput: {
      applied: true,
      before: { id: "demo", nameTh: "สินค้าทดลอง", nameEn: "Fake product", descriptionTh: "ข้อมูลทดลอง", descriptionEn: "Fake copy", priceThb: 100, compareAtPriceThb: null, stock: 5 },
      after: { id: "demo", nameTh: "สินค้าทดลอง", nameEn: "Fake product", descriptionTh: "ข้อมูลทดลอง", descriptionEn: "Fake copy", priceThb: 88, compareAtPriceThb: null, stock: 5 },
    },
  }));
  assert.ok(receiptHtml.includes("Approved") && receiptHtml.includes("Saved to store") && receiptHtml.includes("฿88.00"));
  assert.doesNotMatch(receiptHtml, /฿90/);

  const receiptWithoutDetails = renderToStaticMarkup(Card({
    interaction: { ...interaction, status: "settled", outcome: "accepted" },
    disabled: true,
    onRespond: () => assert.fail(),
    locale: "en",
    callState: "completed",
    callOutput: { applied: true },
  }));
  assert.match(receiptWithoutDetails, /Saved to store\. Change details are unavailable/);
  assert.doesNotMatch(receiptWithoutDetails, /฿90/);

  const failedHtml = renderToStaticMarkup(Card({
    interaction: { ...interaction, status: "settled", outcome: "failed" },
    disabled: true,
    onRespond: () => assert.fail(),
    locale: "th",
    callState: "failed",
    callError: { message: "ข้อมูลเปลี่ยนแล้ว กรุณาอ่านใหม่" },
  }));
  assert.ok(failedHtml.includes("บันทึกไม่สำเร็จ") && failedHtml.includes("ข้อมูลเปลี่ยนแล้ว กรุณาอ่านใหม่") && !failedHtml.includes("อนุมัติแล้ว"));

  const expiredHtml = renderToStaticMarkup(Card({
    interaction: { ...interaction, status: "settled", outcome: "expired" },
    disabled: true,
    onRespond: () => assert.fail(),
    locale: "en",
  }));
  assert.ok(expiredHtml.includes("Expired") && !expiredHtml.includes("Approved"));
});

test("approvalDiffDetails covers price, stock, copy, order, and discount operations cleanly in Thai and English", () => {
  const snap = { id: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel", descriptionTh: "นุ่ม", descriptionEn: "Soft.", priceThb: 199, compareAtPriceThb: null, stock: 42 };
  const stockDiff = approvalDiffDetails("owner-set-stock", { productId: snap.id, expected: snap, mode: "adjust", quantity: -5 }, "en");
  assert.equal(stockDiff[0]?.field, "Stock");
  assert.equal(stockDiff[0]?.delta, "-5 units");

  const orderDiff = approvalDiffDetails("owner-update-order", { orderId: "ord_abc123", expectedStatus: "paid", action: "fulfil" }, "th");
  assert.equal(orderDiff[0]?.target, "ออเดอร์ ORD-ABC123");
  assert.equal(orderDiff[0]?.field, "สถานะออเดอร์");

  const discountDiff = approvalDiffDetails("owner-create-discount", { scope: "product", target: snap.id, percentOff: 10, labelTh: "ลดราคา", labelEn: "Sale", expectedProducts: [snap] }, "en");
  assert.equal(discountDiff[0]?.target, "Cotton bath towel");
  assert.ok(discountDiff[0]?.field.includes("10%"));
  assert.ok(!/[\u2013\u2014]/.test(JSON.stringify(discountDiff)));
});
