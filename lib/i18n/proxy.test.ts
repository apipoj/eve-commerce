import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { NextRequest, NextResponse } from "next/server.js";
import ts from "typescript";
import * as locale from "./locale.ts";

// ECOM-3 plan: proxy.ts detects on Thai storefront URLs only, and always owns the locale header.
const code = ts.transpileModule(readFileSync(new URL("../../proxy.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const exports: { proxy?: (request: NextRequest) => NextResponse; config?: { matcher: string[] } } = {};
const deps: Record<string, unknown> = {
  "next/server": { NextResponse, NextRequest },
  "@/lib/auth/guest": {
    GUEST_COOKIE: "eve_commerce_guest",
    createGuestId: () => "guest:test",
    guestCookieOptions: () => ({ path: "/" }),
    parseGuestId: (value: string | undefined) => value,
  },
  "@/lib/i18n/locale": locale,
};
runInNewContext(code, { exports, URL, Headers, require: (name: string) => {
  assert.ok(Object.hasOwn(deps, name), name);
  return deps[name];
} });
const proxy = exports.proxy!;
const english = { "accept-language": "en-US,en;q=0.9" };
const request = (path: string, headers: Record<string, string> = {}, method = "GET") =>
  new NextRequest(`http://localhost:3000${path}`, { method, headers });
const forwardedLocale = (response: NextResponse) => response.headers.get("x-middleware-request-x-eve-locale");

test("an English browser on a Thai storefront URL gets a 307 to /en with the query and a Vary header", () => {
  const response = proxy(request("/shop?category=kitchen", english));
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location")!).pathname + new URL(response.headers.get("location")!).search, "/en/shop?category=kitchen");
  assert.equal(response.headers.get("vary"), "Accept-Language, Cookie");
});

test("no redirect for a Thai browser, a missing header, a crawler, a prefetch or a POST", () => {
  for (const [headers, method] of [
    [{ "accept-language": "th-TH,th;q=0.9" }, "GET"],
    [{}, "GET"],
    [{ ...english, "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" }, "GET"],
    [{ ...english, rsc: "1" }, "GET"],
    [{ ...english, "next-router-prefetch": "1" }, "GET"],
    [english, "POST"],
  ] as const) {
    const response = proxy(request("/shop", headers, method));
    assert.notEqual(response.status, 307, JSON.stringify(headers));
  }
});

test("the eve_lang cookie wins over Accept-Language, and /en links are never moved", () => {
  assert.equal(proxy(request("/shop", { ...english, cookie: "eve_lang=th" })).status, 200);
  assert.equal(proxy(request("/shop", { "accept-language": "th", cookie: "eve_lang=en" })).status, 307);
  const link = proxy(request("/en/shop", { "accept-language": "th-TH", cookie: "eve_lang=th" }));
  assert.equal(link.status, 200);
  assert.equal(forwardedLocale(link), "en");
});

test("the locale header follows the path, ignores a client-sent value, and admin follows cookie then browser", () => {
  assert.equal(forwardedLocale(proxy(request("/shop", { "x-eve-locale": "en" }))), "th");
  assert.equal(forwardedLocale(proxy(request("/en/cart"))), "en");
  assert.equal(forwardedLocale(proxy(request("/admin", english))), "en");
  assert.equal(forwardedLocale(proxy(request("/admin", { ...english, cookie: "eve_lang=th" }))), "th");
  assert.equal(forwardedLocale(proxy(request("/admin/sign-in"))), "th");
  assert.equal(proxy(request("/admin", english)).status, 200);
});

test("the matcher covers /en and /admin but not the catalog API or llms.txt", () => {
  const matcher = exports.config!.matcher;
  for (const path of ["/en", "/en/:path*", "/admin", "/admin/:path*", "/shop", "/pay/:path*"]) assert.ok(matcher.includes(path), path);
  assert.ok(!matcher.some((path) => path.includes("api") || path.includes("llms")));
});
