import "./test-runtime.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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

// Review of PR #2: Next strips RSC and prefetch signals before the proxy runs, so the bare
// handler passing is not enough. These tests go through Next's own proxy adapter.
const require_ = createRequire(import.meta.url);
const { adapter } = require_("next/dist/server/web/adapter.js") as {
  adapter: (params: Record<string, unknown>) => Promise<{ response: Response }>;
};
const nextConfigSource = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");

async function viaAdapter(path: string, headers: Record<string, string>, skipProxyUrlNormalize: boolean) {
  const previous = process.env.__NEXT_NO_MIDDLEWARE_URL_NORMALIZE;
  if (skipProxyUrlNormalize) process.env.__NEXT_NO_MIDDLEWARE_URL_NORMALIZE = "true";
  else delete process.env.__NEXT_NO_MIDDLEWARE_URL_NORMALIZE;
  try {
    const { response } = await adapter({
      handler: proxy,
      page: "/proxy",
      request: { url: `http://localhost:3000${path}`, method: "GET", headers, nextConfig: {}, page: { name: "/proxy" } },
    });
    return response;
  } finally {
    if (previous === undefined) delete process.env.__NEXT_NO_MIDDLEWARE_URL_NORMALIZE;
    else process.env.__NEXT_NO_MIDDLEWARE_URL_NORMALIZE = previous;
  }
}

test("next.config turns on skipProxyUrlNormalize so the proxy can see RSC and prefetch signals", () => {
  assert.match(nextConfigSource, /skipProxyUrlNormalize:\s*true/);
});

test("through Next's adapter, RSC fetches and prefetches of a Thai storefront URL are not redirected", async () => {
  const cases: Array<[string, Record<string, string>]> = [
    ["/shop?_rsc=test", english],
    ["/shop", { ...english, rsc: "1" }],
    ["/shop", { ...english, "next-router-prefetch": "1" }],
    ["/shop/cotton-bath-towel", { ...english, "next-router-segment-prefetch": "/_tree" }],
  ];
  for (const [path, headers] of cases) {
    const response = await viaAdapter(path, headers, true);
    assert.notEqual(response.status, 307, `${path} ${JSON.stringify(headers)}`);
    assert.equal(response.headers.get("location"), null, path);
  }
});

test("through Next's adapter, a plain page load by an English browser is still redirected", async () => {
  const response = await viaAdapter("/shop?category=kitchen", english, true);
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location")!).pathname, "/en/shop");
});

test("without skipProxyUrlNormalize Next hides the signals and the redirect would fire", async () => {
  const response = await viaAdapter("/shop?_rsc=test", english, false);
  assert.equal(response.status, 307, "this is why next.config must set skipProxyUrlNormalize");
});
