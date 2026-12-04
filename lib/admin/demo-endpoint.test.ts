import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createHmac } from "node:crypto";
import ts from "typescript";
import { z } from "zod";
import * as operators from "drizzle-orm";
import * as schema from "../db/schema/admin.ts";
import { user } from "../db/schema/auth.ts";
import { demoOwnerConfig, demoOwnerSignInStatus } from "./demo-owner-policy.ts";

function endpoint(config: Record<string, string | undefined>, rateLimited = false) {
  class EndpointError extends Error { constructor(status: string) { super(status); } }
  let cookie = false;
  let inserts = 0;
  let expiresAt: Date | undefined;
  const owner = { id: "demo-owner", role: "owner", email: "demo-owner@users.invalid", name: "Demo owner" };
  const exports: { demoOwnerPlugin?: () => { endpoints: { demoOwnerSignIn: (ctx: unknown) => Promise<unknown>; }; }; } = {};
  const source = ts.transpileModule(readFileSync(new URL("../auth/demo-owner.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const deps: Record<string, unknown> = {
    "node:crypto": { createHmac }, zod: { z }, "drizzle-orm": operators,
    "better-auth/api": { APIError: EndpointError, createAuthEndpoint: (_path: string, _options: unknown, handler: unknown) => handler },
    "better-auth/cookies": { setSessionCookie: async (_ctx: unknown, _session: unknown, dontRememberMe: boolean, options: { maxAge: number; }) => {
      assert.equal(dontRememberMe, true, "demo sessions must not refresh to the default lifetime");
      assert.equal(options.maxAge, 3600);
      cookie = true;
    } },
    "@/lib/environment/env": { env: config }, "@/lib/admin/demo-owner-policy": { demoOwnerConfig, demoOwnerSignInStatus },
    "@/lib/db/schema": { ...schema, user },
    "@/lib/db": {
      db: {
        insert(table: unknown) {
          inserts++; return {
            values(values: Record<string, unknown>) {
              if (table === user) { assert.equal(values.id, "demo-owner"); assert.equal(values.role, "owner"); }
              return { onConflictDoUpdate: () => ({ returning: async () => table === user ? [owner] : rateLimited ? [] : [{ recipientKey: "test" }] }) };
            }
          };
        }
      }
    },
  };
  runInNewContext(source, { exports, URL, require(name: string) { assert.ok(Object.hasOwn(deps, name), name); return deps[name]; } });
  const handler = exports.demoOwnerPlugin!().endpoints.demoOwnerSignIn;
  async function call(code = "", origin: string | null = "https://shop.example") {
    const headers = new Headers(origin ? { origin } : {});
    const request = new Request("https://shop.example/api/auth/demo-owner/sign-in", { method: "POST", headers });
    return handler({
      headers, request, body: { accessCode: code }, context: {
        secret: "test-only-secret-never-used-by-app", isTrustedOrigin: (value: string) => value === "https://shop.example",
        internalAdapter: { createSession: async (id: string, dontRememberMe: boolean, override: { expiresAt: Date; }, overrideAll: boolean) => {
          assert.equal(id, "demo-owner");
          assert.equal(dontRememberMe, true);
          assert.equal(overrideAll, true, "Better Auth must apply the expiry override after its defaults");
          expiresAt = override.expiresAt;
          return { token: "fake-session", expiresAt };
        } },
      }, json: (value: unknown) => value
    });
  }
  return { call, state: () => ({ cookie, inserts }), expiry: () => expiresAt?.getTime() };
}
test("demo endpoint returns 404 before DB access when disabled or production code is missing", async () => {
  for (const config of [{}, ...["production", "preview"].map((VERCEL_ENV) => ({ DEMO_OWNER_ENABLED: "true", VERCEL_ENV })), { DEMO_OWNER_ENABLED: "true", NODE_ENV: "production" }]) {
    const ep = endpoint(config);
    await assert.rejects(ep.call(), /NOT_FOUND/);
    assert.deepEqual(ep.state(), { cookie: false, inserts: 0 });
  }
});
test("demo endpoint rejects cross-origin, wrong code and rate limit without creating a session", async () => {
  const config = { DEMO_OWNER_ENABLED: "true", DEMO_OWNER_ACCESS_CODE: "test-only-owner-code", VERCEL_ENV: "production" };
  const ep = endpoint(config);
  await assert.rejects(ep.call(config.DEMO_OWNER_ACCESS_CODE, "https://attacker.example"), /FORBIDDEN/);
  await assert.rejects(ep.call(config.DEMO_OWNER_ACCESS_CODE, null), /FORBIDDEN/);
  await assert.rejects(ep.call("wrong"), /UNAUTHORIZED/);
  assert.equal(ep.state().cookie, false);
  const limited = endpoint(config, true);
  await assert.rejects(limited.call(config.DEMO_OWNER_ACCESS_CODE), /TOO_MANY_REQUESTS/);
  assert.equal(limited.state().cookie, false);
});
test("demo endpoint upserts only the fixed owner and sets Better Auth's session cookie", async () => {
  const ep = endpoint({ DEMO_OWNER_ENABLED: "true", NODE_ENV: "development" });
  const started = Date.now();
  assert.equal(JSON.stringify(await ep.call()), '{"ok":true}');
  assert.equal(ep.state().cookie, true);
  assert.equal(ep.state().inserts, 2);
  assert.ok(ep.expiry()! >= started + 3600_000);
  assert.ok(ep.expiry()! <= Date.now() + 3600_000);
});
