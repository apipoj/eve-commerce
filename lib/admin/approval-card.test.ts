import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as jsxRuntime from "react/jsx-runtime";
import { Children, isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Interaction } from "eve/events";
import { approvalChanges } from "./approval-copy.ts";

type Card = (props: { interaction: Interaction; disabled: boolean; onRespond: (optionId: string) => void; }) => ReactNode;
const source = ts.transpileModule(readFileSync(new URL("../../components/admin/approval-card.tsx", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
const Button = ({ children, disabled, onClick }: { children?: ReactNode; disabled?: boolean; onClick?: () => void; }) => jsxRuntime.jsx("button", { children, disabled, onClick });
const deps: Record<string, unknown> = { "react/jsx-runtime": jsxRuntime, "@/components/ui/button": { Button }, "@/lib/admin/approval-copy": { approvalChanges } };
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
