import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { z } from "zod";
import { localDev, placeholderAuth, routeAuth, vercelOidc, type AuthFn } from "eve/channels/auth";
import type { MemoryScopeContext } from "eve/memory";
import { authenticateOwner } from "./owner-authenticator.ts";
import { hasOwnerRole } from "./authz.ts";
import { isOwnerPrincipal } from "./identity.ts";
import { createStoreOps, OwnerRequired } from "./store-ops.ts";
import { user } from "../db/schema/auth.ts";
import * as guest from "../auth/guest.ts";
import * as scopes from "../auth/scope.ts";

const owner = { principalType: "user", principalId: "better-auth:demo-owner", authenticator: "better-auth-owner", issuer: "eve-commerce-owner", attributes: { role: "owner", workspaceId: "personal:demo-owner" } };
const shopper = { principalType: "user", principalId: "guest:demo", authenticator: "guest-demo", issuer: "eve-commerce-guest", attributes: { workspaceId: "personal:guest:demo" } };

function load<T>(path: string, deps: Record<string, unknown>): T {
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  runInNewContext(source, { exports, process, require(name: string) { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
  return (exports as { default: T; }).default ?? exports as T;
}

test("admin requests cannot fall through to OIDC, local development or guest authentication", async () => {
  for (const session of [null, { user: { id: "shopper" } }]) {
    let fallbackCalls = 0;
    const acceptingFallback = () => { fallbackCalls++; return shopper; };
    const channel = load<{ auth: AuthFn[]; }>("../../agent/channels/eve.ts", {
      "eve/channels/eve": { eveChannel: (config: unknown) => config },
      "eve/channels/auth": { localDev: () => acceptingFallback, vercelOidc: () => acceptingFallback, placeholderAuth: () => acceptingFallback },
      "@/lib/admin/owner-authenticator": { authenticateOwner: (request: Request) => authenticateOwner(request, { getSession: async () => session, isOwner: async () => false }) },
      "@/lib/auth/guest": guest, "@/lib/auth/scope": scopes,
    });
    const response = await routeAuth(new Request("http://localhost/eve/v1/session", { headers: { "x-eve-surface": "admin", cookie: "eve_commerce_guest=guest%3Ademo" } }), channel.auth);
    assert.ok(response instanceof Response);
    assert.equal(response.status, 401);
    assert.equal(fallbackCalls, 0);
  }
});

test("localhost Eve authentication prefers owner, then guest, then local developer", async (t) => {
  const previousEveDev = process.env.EVE_DEV;
  process.env.EVE_DEV = "1";
  t.after(() => {
    if (previousEveDev === undefined) delete process.env.EVE_DEV;
    else process.env.EVE_DEV = previousEveDev;
  });

  const url = "http://127.0.0.1:3000/eve/v1/session";
  const guestCookie = `${guest.GUEST_COOKIE}=guest%3Ademo`;
  const ownerCookies = `${guestCookie}; better-auth.session_token=test-owner-session`;
  const channel = load<{ auth: AuthFn[]; }>("../../agent/channels/eve.ts", {
    "eve/channels/eve": { eveChannel: (config: unknown) => config },
    "eve/channels/auth": { localDev, vercelOidc, placeholderAuth },
    "@/lib/admin/owner-authenticator": {
      authenticateOwner: (request: Request) => authenticateOwner(request, {
        getSession: async (headers) => headers.get("cookie") === ownerCookies
          ? { user: { id: "store-owner" } }
          : null,
        isOwner: async (id) => id === "store-owner",
      }),
    },
    "@/lib/auth/guest": guest,
    "@/lib/auth/scope": scopes,
  });

  await t.test("guest cookie wins over local development auth", async () => {
    const result = await routeAuth(new Request(url, { headers: { cookie: guestCookie } }), channel.auth);
    assert.ok(!(result instanceof Response));
    assert.equal(result.authenticator, "guest-demo");
    assert.equal(result.principalId, "guest:demo");
  });

  await t.test("cookie-free local developer keeps operator and eval grants", async () => {
    const result = await routeAuth(new Request(url), channel.auth);
    assert.ok(!(result instanceof Response));
    assert.equal(result.authenticator, "local-dev");
    assert.equal(result.principalId, "local:developer");
    assert.ok("allowAgentInfo" in result && result.allowAgentInfo === true);
    assert.ok("allowToolStubs" in result && result.allowToolStubs === true);
  });

  await t.test("owner session wins when the guest cookie is also present", async () => {
    const request = new Request(url, { headers: { "x-eve-surface": "admin", cookie: ownerCookies } });
    const result = await routeAuth(request, channel.auth);
    assert.ok(!(result instanceof Response));
    assert.equal(result.authenticator, "better-auth-owner");
    assert.equal(result.principalId, "better-auth:store-owner");
  });
});

test("demo owner revocation is checked on each role read, approval dry run and write", async () => {
  const config = { NODE_ENV: "development", DEMO_OWNER_ENABLED: "true" };
  const product = { id: "demo-product", nameTh: "สินค้าทดลอง", nameEn: "Demo product", descriptionTh: "ข้อมูลสินค้า", descriptionEn: "Demo copy", priceThbSatang: 10000, compareAtThbSatang: null, stock: 4 };
  const expected = { ...product, priceThb: 100, compareAtPriceThb: null };
  const { priceThbSatang: _price, compareAtThbSatang: _compare, ...snapshot } = expected;
  const db = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ role: "owner" }] }) }) }),
    transaction: async (run: (tx: unknown) => unknown) => run({
      select: () => ({ from: (table: unknown) => ({ where: () => ({ for: async () => table === user ? [{ role: "owner" }] : [product] }) }) }),
      update: () => assert.fail("revoked writes must never update data"),
      insert: () => assert.fail("dry runs and revoked writes must never audit an applied action"),
    }),
  };
  const ops = createStoreOps(db as never, config);
  const input = { productId: product.id, expected: snapshot, mode: "set" as const, quantity: 3 };
  assert.equal(await hasOwnerRole(db as never, "demo-owner", config), true);
  assert.equal((await ops.perform("demo-owner", "owner-set-stock", input, { dryRun: true })).applied, false);
  config.DEMO_OWNER_ENABLED = "false";
  assert.equal(await hasOwnerRole(db as never, "demo-owner", config), false);
  assert.equal(await hasOwnerRole(db as never, "real-owner", config), true);
  for (const dryRun of [true, false]) await assert.rejects(ops.perform("demo-owner", "owner-set-stock", input, { dryRun }), OwnerRequired);
});

test("owner personal info and profile memory have no scope or tools; shoppers retain memory", async () => {
  type Context = { session: { auth: { current: unknown; initiator: unknown; }; }; };
  const passthrough = (value: unknown) => value;
  const memory = load<{ scope: (ctx: Context) => string | null; provider: { tools: (ctx: Context) => Promise<unknown>; }; }>("../../agent/memory/personal_info.ts", {
    "eve/memory": { defineMemory: passthrough, defineMemoryProvider: passthrough },
    "eve/tools": { defineTool: passthrough }, zod: { z },
    "@/lib/admin/identity": { isOwnerPrincipal },
    "@/agent/lib/principal-scope": { scopeFromPrincipal: (principal: typeof shopper) => ({ workspaceId: principal.attributes.workspaceId, userId: principal.principalId }) },
    "@/lib/shoppers/profile": { readUserProfile: () => assert.fail("memory must not read DB during scope resolution"), patchUserProfile: () => assert.fail() },
    "@/lib/shoppers/profile-schema": { userProfileSchema: z.object({ name: z.string() }), userProfilePatchSchema: z.object({ name: z.string() }) },
  });
  const profile = load<{ resolveProfileMemoryScope: (ctx: MemoryScopeContext) => string | null; }>("../../agent/lib/profile-memory.ts", {
    "eve/memory": { defineMemoryProvider: passthrough }, zod: { z }, "../../lib/admin/identity.ts": { isOwnerPrincipal },
  });
  for (const current of [owner, null]) {
    const ctx = { session: { auth: { current, initiator: owner } } };
    assert.equal(memory.scope(ctx), null);
    assert.equal(await memory.provider.tools(ctx), null);
    assert.equal(profile.resolveProfileMemoryScope(ctx as unknown as MemoryScopeContext), null);
  }
  const ctx = { session: { auth: { current: shopper, initiator: shopper } } };
  assert.equal(memory.scope(ctx), shopper.attributes.workspaceId);
  assert.ok(await memory.provider.tools(ctx));
  assert.equal(profile.resolveProfileMemoryScope(ctx as unknown as MemoryScopeContext), shopper.attributes.workspaceId);
});
