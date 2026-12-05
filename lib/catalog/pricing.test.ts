import assert from "node:assert/strict";
import test from "node:test";
import { salePriceSatang, salePricing } from "./pricing.ts";
import { catalogPayload } from "../storefront/catalog-api.ts";
import { catalogSeedProducts } from "./seed-data.ts";
import { productJsonLd } from "../storefront/seo.ts";
test("sale prices round in satang to whole baht with a one-baht minimum", () => {
  for (const [original, percent, expected] of [[19900, 10, 17900], [150, 1, 100], [149, 1, 100], [100, 70, 100], [50, 1, 100], [10050, 10, 9000], [21550, 70, 6500]]) {
    assert.equal(salePriceSatang(original!, percent!), expected);
  }
});
test("sale display calculates percent only for a lower payable price", () => {
  assert.deepEqual(salePricing({ priceThbSatang: 17910, compareAtThbSatang: 19900 }), { originalPriceSatang: 19900, percentOff: 10 });
  for (const compareAtThbSatang of [undefined, null, 0, 100, 17910]) assert.equal(salePricing({ priceThbSatang: 17910, compareAtThbSatang }), null);
});
test("catalog adds compareAtPriceThb without changing the payable price or JSON-LD", () => {
  const seed = catalogSeedProducts[0]!;
  const sale = { ...seed, priceThbSatang: 9000, compareAtThbSatang: 10000 };
  const payload = catalogPayload([sale, seed], "https://demo.example", {});
  assert.equal(payload.products[0]?.priceSatang, 9000);
  assert.equal(payload.products[0]?.priceThb, "฿90.00");
  assert.equal(payload.products[0]?.compareAtPriceThb, "฿100.00");
  assert.equal(payload.products[1]?.compareAtPriceThb, null);
  const ld = productJsonLd({ product: sale, origin: "https://demo.example", categoryNameTh: "ของใช้", categoryNameEn: "Home" });
  assert.equal((ld["@graph"][0] as { offers: { price: string; }; }).offers.price, "90.00");
});
