import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { NextConfig } from "next";
import ts from "typescript";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import {
  CRAWLABLE_PATHS,
  pageAlternates,
  parseIndexableFlag,
  priceDecimal,
  productJsonLd,
  robotsConfig,
  serializeJsonLd,
  sitemapEntries,
  storefrontRobots,
} from "./seo.ts";

const origin = "https://shop.example";
const towel = catalogSeedProducts.find((product) => product.id === "cotton-bath-towel")!;
const pillow = catalogSeedProducts.find((product) => product.id === "foam-pillow")!;
const LINE_SEPARATOR = String.fromCharCode(0x2028);

test("INDEXABLE flag is off unless set to 1 or true", () => {
  assert.equal(parseIndexableFlag(undefined), false);
  assert.equal(parseIndexableFlag(""), false);
  assert.equal(parseIndexableFlag("0"), false);
  assert.equal(parseIndexableFlag("false"), false);
  assert.equal(parseIndexableFlag("1"), true);
  assert.equal(parseIndexableFlag("true"), true);
});

test("robots disallows everything when indexing is off", () => {
  const robots = robotsConfig({ indexable: false, origin });
  assert.deepEqual(robots.rules, { userAgent: "*", disallow: "/" });
  assert.equal(robots.sitemap, undefined);
  assert.deepEqual(storefrontRobots(false), { index: false, follow: false });
});

test("robots allows only public paths when indexing is on, never admin paths", () => {
  const robots = robotsConfig({ indexable: true, origin });
  assert.deepEqual(robots.rules, { userAgent: "*", allow: [...CRAWLABLE_PATHS], disallow: "/" });
  assert.equal(robots.sitemap, `${origin}/sitemap.xml`);
  for (const path of ["/cart", "/pay", "/chat", "/en/cart", "/en/pay", "/en/chat"]) {
    assert.ok(CRAWLABLE_PATHS.includes(path as never), `${path} must stay crawlable so its noindex tag is read`);
  }
  const text = JSON.stringify(robots);
  for (const hidden of ["/admin", "sign-in", "settings", "deployment", "context", "/api/auth"]) {
    assert.ok(!text.includes(hidden), `robots must not mention ${hidden}`);
  }
});

function loadModule(path: string, deps: Record<string, unknown>) {
  const exports: { default?: unknown } = {};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(source, { exports, require(name: string) {
    assert.ok(Object.hasOwn(deps, name), name);
    return deps[name];
  } });
  return exports.default;
}

test("robots route never advertises admin with indexing on or off", () => {
  for (const indexable of [false, true]) {
    const robots = loadModule("../../app/robots.ts", {
      "@/lib/environment/indexing": { siteIndexable: () => indexable },
      "@/lib/environment/origin": { applicationOrigin: () => origin },
      "@/lib/storefront/seo": { robotsConfig },
    }) as () => ReturnType<typeof robotsConfig>;
    const config = robots();
    assert.deepEqual(config, robotsConfig({ indexable, origin }));
    assert.ok(!JSON.stringify(config).includes("/admin"));
  }
});

test("admin root and nested routes receive the noindex response header", async () => {
  const config = loadModule("../../next.config.ts", {
    "eve/next": { withEve: (value: NextConfig) => value },
  }) as NextConfig;
  const rules = await config.headers!();
  for (const source of ["/admin", "/admin/:path*"]) {
    assert.ok(rules.some((rule) => rule.source === source && rule.headers.some(
      (header) => header.key.toLowerCase() === "x-robots-tag" && header.value === "noindex, nofollow",
    )), `${source} must send noindex, nofollow`);
  }
});

test("serializeJsonLd escapes characters that could break out of a script tag", () => {
  const input = { name: `</script><b>&${LINE_SEPARATOR}` };
  const out = serializeJsonLd(input);
  assert.ok(!out.includes("<"));
  assert.ok(!out.includes(">"));
  assert.ok(!out.includes("&"));
  assert.ok(!out.includes(LINE_SEPARATOR));
  assert.deepEqual(JSON.parse(out), input);
});

test("priceDecimal writes satang as a two-decimal string", () => {
  assert.equal(priceDecimal(19900), "199.00");
  assert.equal(priceDecimal(4950), "49.50");
});

test("productJsonLd builds Product, Offer and BreadcrumbList with demo wording", () => {
  const data = productJsonLd({
    product: towel,
    origin,
    categoryNameTh: "ของใช้ในบ้าน",
    categoryNameEn: "Home",
    imagePath: "/images/products/cotton-bath-towel.webp",
  });
  const [product, breadcrumbs] = data["@graph"] as [Record<string, any>, Record<string, any>];

  assert.equal(product["@type"], "Product");
  assert.equal(product.sku, "HG-001");
  assert.equal(product.url, `${origin}/shop/cotton-bath-towel`);
  assert.deepEqual(product.image, [`${origin}/images/products/cotton-bath-towel.webp`]);
  assert.match(product.description, /Demo listing/);
  assert.equal(product.offers["@type"], "Offer");
  assert.equal(product.offers.price, "199.00");
  assert.equal(product.offers.priceCurrency, "THB");
  assert.equal(product.offers.availability, "https://schema.org/InStock");
  for (const banned of ["brand", "shippingDetails", "hasMerchantReturnPolicy", "aggregateRating", "review"]) {
    assert.equal(product[banned], undefined, `${banned} must not be claimed`);
    assert.equal(product.offers[banned], undefined, `${banned} must not be claimed on the offer`);
  }

  assert.equal(breadcrumbs["@type"], "BreadcrumbList");
  assert.deepEqual(
    breadcrumbs.itemListElement.map((item: any) => item.item),
    [`${origin}/shop`, `${origin}/shop?category=home`, `${origin}/shop/cotton-bath-towel`],
  );
});

test("productJsonLd leaves out image without a real photo and marks zero stock", () => {
  const data = productJsonLd({
    product: { ...pillow, stock: 0 },
    origin,
    categoryNameTh: "ของใช้ในบ้าน",
    categoryNameEn: "Home",
  });
  const [product] = data["@graph"] as [Record<string, any>, Record<string, any>];
  assert.equal(product.image, undefined);
  assert.equal(product.offers.availability, "https://schema.org/OutOfStock");
});

test("sitemap lists every page once per language: 80 entries, each with th, en and x-default alternates", () => {
  const entries = sitemapEntries(origin, catalogSeedProducts.map((product) => product.id));
  assert.equal(entries.length, 2 * (2 + 8 + catalogSeedProducts.length));
  assert.equal(entries.length, 80);
  assert.equal(entries[0]?.url, `${origin}/shop`);
  assert.ok(entries.some((entry) => entry.url === `${origin}/shop?category=kitchen`));
  assert.ok(entries.some((entry) => entry.url === `${origin}/shop/stainless-kettle`));
  assert.ok(entries.some((entry) => entry.url === `${origin}/en/shop?category=kitchen`));
  assert.ok(entries.some((entry) => entry.url === `${origin}/en/shop/stainless-kettle`));
  assert.ok(entries.some((entry) => entry.url === `${origin}/en/shop/about`));
  assert.equal(new Set(entries.map((entry) => entry.url)).size, 80);
  assert.ok(entries.every((entry) => !/cart|pay|chat|sign-in/.test(entry.url)));
  for (const entry of entries) {
    const languages = entry.alternates?.languages as Record<string, string> & { th: string; en: string };
    assert.deepEqual(Object.keys(languages).sort(), ["en", "th", "x-default"], entry.url);
    assert.equal(languages["x-default"], languages.th, "x-default is the Thai URL");
    assert.ok(languages.en.startsWith(`${origin}/en/`), entry.url);
    assert.ok(!languages.th.includes("/en/"), entry.url);
    assert.ok([languages.th, languages.en].includes(entry.url), "each entry is one of its own alternates");
  }
});

test("pageAlternates gives each language its own canonical and the same hreflang set", () => {
  const thai = pageAlternates("th", "/shop/cotton-bath-towel");
  const english = pageAlternates("en", "/shop/cotton-bath-towel");
  assert.equal(thai.canonical, "/shop/cotton-bath-towel");
  assert.equal(english.canonical, "/en/shop/cotton-bath-towel");
  assert.deepEqual(thai.languages, english.languages);
  assert.deepEqual(english.languages, {
    th: "/shop/cotton-bath-towel",
    en: "/en/shop/cotton-bath-towel",
    "x-default": "/shop/cotton-bath-towel",
  });
  assert.equal(pageAlternates("en", "/shop?category=kitchen").canonical, "/en/shop?category=kitchen");
});

test("English productJsonLd uses the English name, language, category, URLs and breadcrumbs", () => {
  const data = productJsonLd({
    product: towel,
    origin,
    categoryNameTh: "ของใช้ในบ้าน",
    categoryNameEn: "Home",
    imagePath: "/images/products/cotton-bath-towel.webp",
    locale: "en",
  });
  const [product, breadcrumbs] = data["@graph"] as [Record<string, any>, Record<string, any>];
  assert.equal(product.name, towel.nameEn);
  assert.equal(product.inLanguage, "en");
  assert.equal(product.url, `${origin}/en/shop/cotton-bath-towel`);
  assert.equal(product.category, "Home");
  assert.equal(product.offers.priceCurrency, "THB");
  assert.equal(product.offers.price, "199.00");
  assert.ok(product.description.includes(towel.descriptionEn));
  assert.ok(!/[\u0E00-\u0E3E\u0E40-\u0E7F]/.test(JSON.stringify(data)), "English JSON-LD holds no Thai text");
  assert.deepEqual(
    breadcrumbs.itemListElement.map((item: any) => item.item),
    [`${origin}/en/shop`, `${origin}/en/shop?category=home`, `${origin}/en/shop/cotton-bath-towel`],
  );
  assert.deepEqual(
    breadcrumbs.itemListElement.map((item: any) => item.name),
    ["Shop", "Home", towel.nameEn],
  );
});
