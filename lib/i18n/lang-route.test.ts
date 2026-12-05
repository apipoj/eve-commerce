import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";
import * as locale from "./locale.ts";

// ECOM-3 plan: the switch POSTs to /lang, which sets eve_lang for one year (SameSite Lax) and answers 303.
const code = ts.transpileModule(readFileSync(new URL("../../app/lang/route.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const exports: { POST?: (request: Request) => Promise<Response> } = {};
runInNewContext(code, { exports, Response, URL, require: (name: string) => {
  assert.equal(name, "@/lib/i18n/locale");
  return locale;
} });
const post = (fields: Record<string, string>, url = "http://localhost:3000/lang") =>
  exports.POST!(new Request(url, { method: "POST", body: new URLSearchParams(fields) }));

test("POST /lang saves the choice for a year and returns 303 to the same page in the other language", async () => {
  const toEnglish = await post({ to: "en", from: "/shop/cotton-bath-towel?x=1" });
  assert.equal(toEnglish.status, 303);
  assert.equal(toEnglish.headers.get("location"), "/en/shop/cotton-bath-towel?x=1");
  assert.equal(toEnglish.headers.get("set-cookie"), "eve_lang=en; Path=/; Max-Age=31536000; SameSite=Lax");
  const toThai = await post({ to: "th", from: "/en/pay/abc123token" });
  assert.equal(toThai.headers.get("location"), "/pay/abc123token");
  assert.match(toThai.headers.get("set-cookie")!, /^eve_lang=th;/);
});

test("POST /lang marks the cookie Secure on https, refuses off-site targets and unknown languages", async () => {
  const secure = await post({ to: "en", from: "/shop" }, "https://shop.example/lang");
  assert.match(secure.headers.get("set-cookie")!, /; Secure$/);
  const offSite = await post({ to: "en", from: "//evil.example/shop" });
  assert.equal(offSite.headers.get("location"), "/en/shop");
  const unknown = await post({ to: "fr", from: "/shop" });
  assert.equal(unknown.status, 400);
  assert.equal(unknown.headers.get("set-cookie"), null);
});
