import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adminLocale,
  detectionRedirect,
  isCrawlerAgent,
  localePath,
  negotiateLocale,
  pathLocale,
  splitLocalePath,
  switchTarget,
  tr,
  type DetectionInput,
} from "./locale.ts";

// ECOM-3 plan: English lives under /en, Thai stays at the plain URLs.
test("localePath and splitLocalePath map Thai-form paths to /en and back", () => {
  assert.equal(localePath("en", "/shop"), "/en/shop");
  assert.equal(localePath("en", "/shop?category=kitchen"), "/en/shop?category=kitchen");
  assert.equal(localePath("en", "/shop/cotton-bath-towel"), "/en/shop/cotton-bath-towel");
  assert.equal(localePath("en", "/en/cart"), "/en/cart");
  assert.equal(localePath("th", "/en/cart"), "/cart");
  assert.equal(localePath("en", "/"), "/en");
  assert.deepEqual(splitLocalePath("/en/pay/tok_1"), { locale: "en", path: "/pay/tok_1" });
  assert.deepEqual(splitLocalePath("/en"), { locale: "en", path: "/" });
  assert.deepEqual(splitLocalePath("/enough"), { locale: "th", path: "/enough" });
  assert.equal(pathLocale("/en/shop"), "en");
  assert.equal(pathLocale("/shop"), "th");
  assert.equal(tr("en", "ไทย", "English"), "English");
  assert.equal(tr("th", "ไทย", "English"), "ไทย");
});

// ECOM-3 plan: the switch keeps the current page, query and token.
test("switchTarget keeps the page, query and payment token in the other language", () => {
  assert.equal(switchTarget("/shop/cotton-bath-towel", "en"), "/en/shop/cotton-bath-towel");
  assert.equal(switchTarget("/en/shop/cotton-bath-towel", "th"), "/shop/cotton-bath-towel");
  assert.equal(switchTarget("/shop?category=kitchen&q=kettle", "en"), "/en/shop?category=kitchen&q=kettle");
  assert.equal(switchTarget("/en/shop?category=kitchen", "th"), "/shop?category=kitchen");
  assert.equal(switchTarget("/pay/abc123token", "en"), "/en/pay/abc123token");
  assert.equal(switchTarget("/en/pay/abc123token", "th"), "/pay/abc123token");
  assert.equal(switchTarget("/en/cart", "th"), "/cart");
  assert.equal(switchTarget("/chat?product=foam-pillow", "en"), "/en/chat?product=foam-pillow");
  assert.equal(switchTarget("/admin", "en"), "/admin");
});

test("switchTarget refuses off-site, odd and non-storefront targets", () => {
  for (const bad of ["//evil.example", "https://evil.example/shop", "/\\evil.example", "/shop\r\nSet-Cookie: x=1", "", null, undefined, "shop", "/api/catalog", "/eve/session"]) {
    assert.equal(switchTarget(bad, "en"), "/en/shop", String(bad));
    assert.equal(switchTarget(bad, "th"), "/shop", String(bad));
  }
});

test("negotiateLocale lets the top-weighted language decide", () => {
  assert.equal(negotiateLocale("th-TH,th;q=0.9,en;q=0.5"), "th");
  assert.equal(negotiateLocale("en-US,en;q=0.9"), "en");
  assert.equal(negotiateLocale("en;q=0.5, th;q=0.9"), "th");
  assert.equal(negotiateLocale("fr-FR,fr;q=0.9"), "en");
  assert.equal(negotiateLocale("ja"), "en");
  assert.equal(negotiateLocale("th;q=0, en;q=0.4"), "en");
  assert.equal(negotiateLocale("*"), undefined);
  assert.equal(negotiateLocale(""), undefined);
  assert.equal(negotiateLocale(undefined), undefined);
});

const browser: DetectionInput = {
  method: "GET",
  pathname: "/shop",
  search: "",
  acceptLanguage: "en-US,en;q=0.9",
  cookieLocale: undefined,
  userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36",
  isPrefetchOrRsc: false,
};
const detect = (change: Partial<DetectionInput>) => detectionRedirect({ ...browser, ...change });

// ECOM-3 plan: detection moves only Thai storefront page loads, 307 target kept with its query.
test("detection sends an English browser from a Thai storefront URL to its /en twin", () => {
  assert.equal(detect({}), "/en/shop");
  assert.equal(detect({ pathname: "/shop/cotton-bath-towel" }), "/en/shop/cotton-bath-towel");
  assert.equal(detect({ pathname: "/shop", search: "?category=kitchen" }), "/en/shop?category=kitchen");
  assert.equal(detect({ pathname: "/pay/abc123token" }), "/en/pay/abc123token");
  assert.equal(detect({ pathname: "/cart" }), "/en/cart");
  assert.equal(detect({ pathname: "/chat", search: "?product=foam-pillow" }), "/en/chat?product=foam-pillow");
  assert.equal(detect({ method: "HEAD" }), "/en/shop");
  assert.equal(detect({ acceptLanguage: "fr-FR,fr;q=0.9" }), "/en/shop");
});

test("detection leaves Thai browsers, missing headers and every non-GET alone", () => {
  assert.equal(detect({ acceptLanguage: "th-TH,th;q=0.9,en;q=0.8" }), undefined);
  assert.equal(detect({ acceptLanguage: undefined }), undefined);
  assert.equal(detect({ acceptLanguage: "*" }), undefined);
  for (const method of ["POST", "PUT", "DELETE", "PATCH"]) assert.equal(detect({ method }), undefined, method);
});

test("the saved eve_lang cookie overrides Accept-Language in both directions", () => {
  assert.equal(detect({ cookieLocale: "th" }), undefined);
  assert.equal(detect({ cookieLocale: "en", acceptLanguage: "th-TH,th;q=0.9" }), "/en/shop");
  assert.equal(detect({ cookieLocale: "en", acceptLanguage: undefined }), "/en/shop");
  assert.equal(detect({ cookieLocale: "xx" }), "/en/shop");
  assert.equal(detect({ cookieLocale: "xx", acceptLanguage: "th" }), undefined);
});

test("detection never moves /en links, prefetches, crawlers or non-storefront paths", () => {
  for (const cookieLocale of ["th", "en", undefined]) {
    assert.equal(detect({ pathname: "/en/shop", cookieLocale, acceptLanguage: "th-TH" }), undefined);
    assert.equal(detect({ pathname: "/en/cart", cookieLocale }), undefined);
  }
  assert.equal(detect({ isPrefetchOrRsc: true }), undefined);
  for (const pathname of ["/api/catalog", "/llms.txt", "/admin", "/admin/sign-in", "/eve/session", "/robots.txt", "/sitemap.xml", "/", "/lang"]) {
    assert.equal(detect({ pathname }), undefined, pathname);
  }
  for (const userAgent of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.1; +https://openai.com/gptbot)",
    "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "facebookexternalhit/1.1",
    "Slackbot-LinkExpanding 1.0",
  ]) {
    assert.ok(isCrawlerAgent(userAgent), userAgent);
    assert.equal(detect({ userAgent }), undefined, userAgent);
  }
  assert.equal(isCrawlerAgent(browser.userAgent), false);
  assert.equal(isCrawlerAgent(undefined), false);
});

test("admin has one URL and follows the cookie, then Accept-Language, then Thai", () => {
  assert.equal(adminLocale("en", "th-TH"), "en");
  assert.equal(adminLocale("th", "en-US"), "th");
  assert.equal(adminLocale(undefined, "en-US,en;q=0.9"), "en");
  assert.equal(adminLocale(undefined, "th-TH,th;q=0.9"), "th");
  assert.equal(adminLocale(undefined, undefined), "th");
  assert.equal(adminLocale("junk", undefined), "th");
});
