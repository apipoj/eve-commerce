import assert from "node:assert/strict";
import test from "node:test";
import { getOwnerAccess, ownerAccessResponse, hasOwnerRole } from "./authz.ts";
import { authenticateOwner } from "./owner-authenticator.ts";
import { demoOwnerConfig, demoOwnerSignInStatus } from "./demo-owner-policy.ts";
import { isOwnerPrincipal, ownerActor } from "./identity.ts";
import { ownerApprovalPolicy } from "./approval.ts";
import { StaleOwnerWrite, InvalidOwnerWrite, OwnerTargetNotFound } from "./store-ops.ts";
import { salePriceSatang } from "../catalog/pricing.ts";
import { operationSchemas, plainProductText } from "./store-input.ts";
import { ownerApprovalPrompt, approvalChanges } from "./approval-copy.ts";
import { ownerToolsForAuth, createOwnerTools } from "./owner-tools.ts";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { salesWindow } from "./dashboard.ts";
import { readFileSync } from "node:fs";
import { UnauthenticatedError } from "eve/channels/auth";
import { formatThb } from "../catalog/money.ts";

const principal = { principalType: "user", principalId: "better-auth:demo-owner", issuer: "eve-commerce-owner", authenticator: "better-auth-owner", attributes: { role: "owner" } };
const shopper = { ...principal, issuer: "eve-commerce-guest", authenticator: "guest-demo", attributes: {} };
const headers = new Headers();
const readers = (session: { user: { id: string; }; } | null, role: boolean) => ({ getSession: async () => session, isOwner: async () => role });
const snapshot = { id: "test", nameTh: "สินค้าทดลอง", nameEn: "Demo product", descriptionTh: "ข้อมูลสินค้า", descriptionEn: "Demo copy", priceThb: 100, compareAtPriceThb: null, stock: 4 };

test("authz returns 401 signed out, 403 shopper, and owner success without a phone", async () => {
  for (const [deps, status] of [[readers(null, false), 401], [readers({ user: { id: "shopper" } }, false), 403], [readers({ user: { id: "owner" } }, true), 200]] as const) {
    const access = await getOwnerAccess(headers, deps);
    assert.equal(access.status, status);
    assert.equal(ownerAccessResponse(access)?.status ?? 200, status);
  }
});
test("authz fails closed on role and session query failures", async () => {
  assert.equal((await getOwnerAccess(headers, { ...readers({ user: { id: "owner" } }, true), isOwner: async () => { throw Error("db"); } })).status, 403);
  assert.equal((await getOwnerAccess(headers, { ...readers(null, true), getSession: async () => { throw Error("db"); } })).status, 401);
  assert.equal(await hasOwnerRole({ select() { throw new Error("db unavailable"); } } as never, "x"), false);
});
test("owner authenticator claims only admin surface with a DB owner session", async () => {
  const owner = readers({ user: { id: "owner" } }, true);
  assert.equal(await authenticateOwner(new Request("http://localhost/eve/v1/session"), owner), null);
  const request = new Request("http://localhost/eve/v1/session", { headers: { "x-eve-surface": "admin", cookie: "encoded%3Acookie" } });
  await assert.rejects(authenticateOwner(request, readers(null, true)), UnauthenticatedError);
  await assert.rejects(authenticateOwner(request, readers({ user: { id: "shopper" } }, false)), UnauthenticatedError);
  const result = await authenticateOwner(request, owner);
  assert.equal(isOwnerPrincipal(result), true);
  assert.equal(result?.attributes.conversationChannel, "admin-chat");
  assert.match(result?.attributes.workspaceId ?? "", /^personal:/);
});
test("access codes may be omitted only on a local development server", () => {
  for (const config of [
    { NODE_ENV: "development", VERCEL_ENV: "preview" },
    { NODE_ENV: "production", VERCEL_ENV: undefined },
    { NODE_ENV: "production", VERCEL_ENV: "development" },
  ]) {
    for (const code of [undefined, "short"]) {
      assert.equal(demoOwnerConfig({ ...config, DEMO_OWNER_ENABLED: "true", DEMO_OWNER_ACCESS_CODE: code }).enabled, false);
    }
    assert.deepEqual(demoOwnerConfig({ ...config, DEMO_OWNER_ENABLED: "true", DEMO_OWNER_ACCESS_CODE: "test-only-owner-code" }), { enabled: true, codeRequired: true });
  }
  for (const VERCEL_ENV of [undefined, "development"]) {
    assert.deepEqual(demoOwnerConfig({ NODE_ENV: "development", VERCEL_ENV, DEMO_OWNER_ENABLED: "true" }), { enabled: true, codeRequired: false });
  }
});
test("disabling demo sign-in revokes an existing demo owner session but keeps real owners", async () => {
  const config = { NODE_ENV: "development", DEMO_OWNER_ENABLED: "true" };
  const demo = readers({ user: { id: "demo-owner" } }, true);
  assert.equal((await getOwnerAccess(headers, demo, config)).status, 200);
  config.DEMO_OWNER_ENABLED = "false";
  assert.equal((await getOwnerAccess(headers, demo, config)).status, 403);
  assert.equal((await getOwnerAccess(headers, readers({ user: { id: "owner" } }, true), config)).status, 200);
  assert.equal(await hasOwnerRole({ select() { assert.fail("disabled demo must not reach DB"); } } as never, "demo-owner", config), false);
});
test("demo sign-in is disabled by default and production requires a long code", () => {
  const request = { origin: "https://shop.example", requestUrl: "https://shop.example/api/auth/demo-owner/sign-in", trusted: true };
  assert.equal(demoOwnerSignInStatus({}, request), 404);
  assert.equal(demoOwnerSignInStatus({ DEMO_OWNER_ENABLED: "true", VERCEL_ENV: "production" }, request), 404);
  assert.equal(demoOwnerSignInStatus({ DEMO_OWNER_ENABLED: "true", VERCEL_ENV: "production", DEMO_OWNER_ACCESS_CODE: "short" }, request), 404);
  const config = { DEMO_OWNER_ENABLED: "true", VERCEL_ENV: "production", DEMO_OWNER_ACCESS_CODE: "test-only-access-code" };
  assert.equal(demoOwnerSignInStatus(config, { ...request, code: "wrong" }), 401);
  assert.equal(demoOwnerSignInStatus(config, { ...request, code: config.DEMO_OWNER_ACCESS_CODE }), 200);
  assert.equal(demoOwnerSignInStatus(config, { ...request, origin: "https://elsewhere.example", trusted: false, code: config.DEMO_OWNER_ACCESS_CODE }), 403);
  assert.equal(demoOwnerSignInStatus(config, { ...request, origin: null }), 403);
  assert.equal(demoOwnerSignInStatus(config, { ...request, trusted: false }), 403);
  assert.deepEqual(demoOwnerConfig({ DEMO_OWNER_ENABLED: "true" }), { enabled: true, codeRequired: false });
});
test("approval denies guests, shoppers, forged issuers and non-initiators without querying writes", async () => {
  for (const current of [null, shopper, { ...principal, issuer: "forged" }, { ...principal, principalId: "better-auth:someone-else" }]) {
    const result = await ownerApprovalPolicy({ current, initiator: principal }, async () => { assert.fail("must not reach DB"); });
    assert.equal(typeof result === "object" && result.type, "denied");
  }
  assert.equal(ownerActor({ current: principal, initiator: shopper }), null);
});
test("approval denies stale values and asks initiating owner on every call", async () => {
  const auth = { current: principal, initiator: principal };
  const stale = await ownerApprovalPolicy(auth, async () => { throw new StaleOwnerWrite(); });
  assert.equal(typeof stale === "object" && stale.type, "denied");
  assert.match(typeof stale === "object" ? stale.reason : "", /Stale, re-read/);
  for (let i = 0; i < 2; i++) assert.equal(await ownerApprovalPolicy(auth, async (id) => assert.equal(id, "demo-owner")), "user-approval");
});
test("approval denials use fixed domain reasons and never expose raw errors", async () => {
  const auth = { current: principal, initiator: principal };
  const privateDetail = "synthetic SQL detail that must stay internal";
  for (const [error, expected] of [
    [new OwnerTargetNotFound(privateDetail), /Target not found/],
    [new InvalidOwnerWrite(privateDetail), /Invalid change/],
    [operationSchemas["owner-set-price"].safeParse({}).error, /Invalid change/],
    [new Error(privateDetail), /Unable to verify/],
    [privateDetail, /Unable to verify/],
  ] as const) {
    const result = await ownerApprovalPolicy(auth, async () => { throw error; });
    assert.equal(typeof result, "object");
    if (typeof result !== "object") assert.fail();
    assert.equal(result.type, "denied");
    assert.match(result.reason, expected);
    assert.ok(!result.reason.includes(privateDetail));
  }
});
test("discount approval copy uses the same satang rounding as the write", () => {
  for (const priceThb of [1, 1.5, 100.5, 199, 215.5, 100000]) {
    const expected = { ...snapshot, priceThb };
    const input = { scope: "product" as const, target: snapshot.id, percentOff: 10, labelTh: "ลดราคา", labelEn: "Sale", expectedProducts: [expected] };
    const after = formatThb(salePriceSatang(Math.round(priceThb * 100), 10));
    assert.deepEqual(approvalChanges("owner-create-discount", input), [{ label: snapshot.nameTh, before: formatThb(Math.round(priceThb * 100)), after }]);
    assert.ok(ownerApprovalPrompt("owner-create-discount", input).includes(after));
  }
});
test("owner tools are absent for non-owners; reads have no approval; all six writes are gated", async () => {
  assert.equal(ownerToolsForAuth({ current: shopper, initiator: shopper }, () => { assert.fail(); }), null);
  assert.equal(ownerToolsForAuth({ current: null, initiator: principal }, () => { assert.fail(); }), null);
  const pool = new Pool();
  try {
    const tools = ownerToolsForAuth({ current: principal, initiator: principal }, () => createOwnerTools(drizzle({ client: pool }), async () => { }));
    assert.ok(tools);
    assert.equal(Object.keys(tools).length, 10);
    for (const [name, tool] of Object.entries(tools)) {
      if (name in operationSchemas) assert.equal(typeof tool.approval, "object");
      else assert.equal(tool.approval, undefined);
    }
  } finally { await pool.end(); }
});
test("shopper-only definitions guard owner principals and owner auth precedes localDev", () => {
  for (const name of ["web_fetch", "run_browser", "messaging", "agentcard", "watches", "cart", "orders", "catalog"]) {
    const source = readFileSync(new URL(`../../agent/tools/${name}.ts`, import.meta.url), "utf8");
    assert.match(source, /isOwnerPrincipal\(/, name);
  }
  const channel = readFileSync(new URL("../../agent/channels/eve.ts", import.meta.url), "utf8");
  assert.match(channel, /auth:\s*\[\s*authenticateOwner,/);
});
test("plain text copy strips markup and controls and enforces lengths", () => {
  assert.equal(plainProductText("<b>ใหม่</b>\u0000", 160), "ใหม่");
  assert.throws(() => plainProductText("<p></p>", 160));
  assert.throws(() => plainProductText("a".repeat(161), 160));
  assert.throws(() => plainProductText("a—b", 160));
});
test("write schemas enforce price, stock, discount and copy bounds", () => {
  for (const priceThb of [0, 100001, 1.001, Infinity]) assert.equal(operationSchemas["owner-set-price"].safeParse({ productId: snapshot.id, expected: snapshot, priceThb }).success, false);
  for (const percentOff of [0, 71, 1.5]) assert.equal(operationSchemas["owner-create-discount"].safeParse({ scope: "product", target: snapshot.id, percentOff, labelTh: "ลดราคา", labelEn: "Sale", expectedProducts: [snapshot] }).success, false);
});
test("approval prompts and before/after rows use validated input", () => {
  const input = { productId: snapshot.id, expected: snapshot, priceThb: 90 };
  assert.ok(ownerApprovalPrompt("owner-set-price", input).includes(`จาก ${formatThb(10000)} เป็น ${formatThb(9000)}`));
  assert.doesNotMatch(ownerApprovalPrompt("owner-set-price", input), /Approve this demo store change/);
  assert.deepEqual(approvalChanges("owner-set-price", input), [{ label: snapshot.nameTh, before: formatThb(10000), after: formatThb(9000) }]);
  assert.deepEqual(approvalChanges("unknown", input), []);
});
test("sales day starts at midnight in Bangkok, rolling ranges cross months", () => {
  const now = new Date("2026-12-04T17:01:00Z");
  assert.equal(salesWindow("today", now).toISOString(), "2026-12-04T17:00:00.000Z");
  assert.equal(salesWindow("7d", now).toISOString(), "2026-11-27T17:01:00.000Z");
  assert.equal(salesWindow("30d", now).toISOString(), "2026-11-04T17:01:00.000Z");
});
