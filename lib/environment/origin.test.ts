import assert from "node:assert/strict";
import test from "node:test";
import { originFromHost, resolveApplicationOrigin } from "./resolve-origin.ts";
import { catalogSeedProducts } from "../catalog/seed-data.ts";
import { buildLlmsTxt } from "../storefront/llms.ts";
import { catalogPayload } from "../storefront/catalog-api.ts";
import { productJsonLd, robotsConfig, sitemapEntries } from "../storefront/seo.ts";

const PRODUCTION = "https://example-shop.vercel.app";

test("originFromHost accepts a hostname or an absolute URL", () => {
  assert.equal(originFromHost("example-shop.vercel.app"), PRODUCTION);
  assert.equal(originFromHost("https://example-shop.vercel.app/shop"), PRODUCTION);
});

test("development uses BETTER_AUTH_URL, including localhost", () => {
  assert.equal(
    resolveApplicationOrigin({
      betterAuthUrl: "http://127.0.0.1:3100",
      nodeEnv: "development",
    }),
    "http://127.0.0.1:3100",
  );
});

test("development falls back to localhost when BETTER_AUTH_URL is unset", () => {
  assert.equal(resolveApplicationOrigin({ nodeEnv: "development" }), "http://127.0.0.1:3000");
});

test("production uses BETTER_AUTH_URL when it is a public origin", () => {
  assert.equal(
    resolveApplicationOrigin({
      betterAuthUrl: `${PRODUCTION}/`,
      vercelEnv: "production",
      vercelProjectProductionUrl: "other.vercel.app",
      nodeEnv: "production",
    }),
    PRODUCTION,
  );
});

test("production falls back to VERCEL_PROJECT_PRODUCTION_URL when BETTER_AUTH_URL is unset", () => {
  assert.equal(
    resolveApplicationOrigin({
      vercelEnv: "production",
      vercelProjectProductionUrl: "example-shop.vercel.app",
      nodeEnv: "production",
    }),
    PRODUCTION,
  );
});

test("production ignores a localhost BETTER_AUTH_URL and uses VERCEL_PROJECT_PRODUCTION_URL", () => {
  assert.equal(
    resolveApplicationOrigin({
      betterAuthUrl: "http://127.0.0.1:3000",
      vercelEnv: "production",
      vercelProjectProductionUrl: "example-shop.vercel.app",
      nodeEnv: "production",
    }),
    PRODUCTION,
  );
  assert.equal(
    resolveApplicationOrigin({
      betterAuthUrl: "http://localhost:3000",
      vercelProjectProductionUrl: "https://example-shop.vercel.app",
      nodeEnv: "production",
    }),
    PRODUCTION,
  );
});

test("a production build never returns localhost or 127.0.0.1", () => {
  const cases = [
    { betterAuthUrl: PRODUCTION, nodeEnv: "production" as const },
    {
      betterAuthUrl: "http://127.0.0.1:3000",
      vercelProjectProductionUrl: "example-shop.vercel.app",
      nodeEnv: "production" as const,
    },
    { vercelEnv: "production" as const, vercelProjectProductionUrl: "example-shop.vercel.app" },
  ];
  for (const input of cases) {
    const origin = resolveApplicationOrigin(input);
    assert.equal(origin.startsWith("https://"), true, origin);
    assert.doesNotMatch(origin, /localhost|127\.0\.0\.1/i);
  }

  assert.throws(
    () =>
      resolveApplicationOrigin({
        betterAuthUrl: "http://127.0.0.1:3000",
        vercelEnv: "production",
        nodeEnv: "production",
      }),
    /BETTER_AUTH_URL|VERCEL_PROJECT_PRODUCTION_URL/,
  );
});

test("sitemap, robots, JSON-LD, llms.txt and catalog URLs stay on the production origin", () => {
  const product = catalogSeedProducts[0]!;
  const robots = JSON.stringify(robotsConfig({ indexable: true, origin: PRODUCTION }));
  const sitemap = JSON.stringify(sitemapEntries(PRODUCTION, [product.id]));
  const jsonLd = JSON.stringify(
    productJsonLd({
      product,
      origin: PRODUCTION,
      categoryNameTh: "ของใช้ในบ้าน",
      categoryNameEn: "Home",
      imagePath: "/images/products/cotton-bath-towel.webp",
    }),
  );
  const llms = buildLlmsTxt({ origin: PRODUCTION, products: catalogSeedProducts.slice(0, 1) });
  const catalog = JSON.stringify(catalogPayload([product], PRODUCTION, {}));
  for (const text of [robots, sitemap, jsonLd, llms, catalog]) {
    assert.match(text, new RegExp(PRODUCTION.replaceAll(".", "\\.")));
    assert.doesNotMatch(text, /localhost|127\.0\.0\.1/i);
  }
});
