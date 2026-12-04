import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import {
  CRAWLABLE_PATHS,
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
  for (const path of ["/cart", "/pay", "/chat"]) {
    assert.ok(CRAWLABLE_PATHS.includes(path as never), `${path} must stay crawlable so its noindex tag is read`);
  }
  const text = JSON.stringify(robots);
  for (const hidden of ["sign-in", "settings", "deployment", "context", "/api/auth"]) {
    assert.ok(!text.includes(hidden), `robots must not mention ${hidden}`);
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

test("sitemap lists the store, about page, 8 categories and every product", () => {
  const entries = sitemapEntries(origin, catalogSeedProducts.map((product) => product.id));
  assert.equal(entries.length, 2 + 8 + catalogSeedProducts.length);
  assert.equal(entries[0]?.url, `${origin}/shop`);
  assert.ok(entries.some((entry) => entry.url === `${origin}/shop?category=kitchen`));
  assert.ok(entries.some((entry) => entry.url === `${origin}/shop/stainless-kettle`));
  assert.ok(entries.every((entry) => !/cart|pay|chat|sign-in/.test(entry.url)));
});
