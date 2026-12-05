import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { z } from "zod";
import { isOwnerPrincipal } from "./identity.ts";
import { catalogCategories } from "../catalog/seed-data.ts";

type Context = { session: { auth: { current: unknown; initiator: unknown; }; }; channel: { kind: string; }; };
function loadResolver(name: string) {
  const source = ts.transpileModule(readFileSync(new URL(`../../agent/tools/${name}.ts`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const passthrough = (input: unknown) => input;
  const deps: Record<string, unknown> = {
    "@/lib/admin/identity": { isOwnerPrincipal },
    "eve/tools": { defineDynamic: passthrough, defineTool: passthrough, defineWorkflowTool: passthrough },
    "eve/context": { defineState: () => ({}) }, zod: { z },
    "eve/tools/web_fetch": { default: {} },
    "@agent-cards/commerce-sdk": { buyToolDefinition: () => ({ input_schema: z.object({}), description: "mock" }) },
    "@/lib/environment/env": { env: { KERNEL_API_KEY: "fake-test-only", AGENTCARD_CLIENT_ID: "fake-test-only", AGENTCARD_CLIENT_SECRET: "fake-test-only" } },
    "@/lib/catalog/seed-data": { catalogCategories },
  };
  const exports: { default?: (ctx: Context) => unknown; } = {};
  runInNewContext(source, { exports, require: (key: string) => deps[key] ?? {} });
  assert.equal(typeof exports.default, "function");
  return exports.default!;
}
const principal = { principalType: "user", principalId: "better-auth:demo-owner", authenticator: "better-auth-owner", issuer: "eve-commerce-owner", attributes: { role: "owner" } };
test("owners never receive browser, fetch, native messaging, Agentcard, watch or shopper tools", () => {
  const ctx = { session: { auth: { current: principal, initiator: principal } }, channel: { kind: "channel:linq" } };
  for (const name of ["web_fetch", "run_browser", "messaging", "agentcard", "watches", "cart", "orders", "catalog"]) assert.equal(loadResolver(name)(ctx), null, name);
});
test("guest shoppers retain first-party catalog, cart and order tools", () => {
  const guest = { principalType: "user", principalId: "guest:demo", issuer: "eve-commerce-guest", authenticator: "guest-demo", attributes: {} };
  const ctx = { session: { auth: { current: guest, initiator: guest } }, channel: { kind: "channel:eve" } };
  for (const name of ["cart", "orders", "catalog"]) assert.ok(loadResolver(name)(ctx), name);
});
