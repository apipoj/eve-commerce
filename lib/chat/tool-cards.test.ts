import assert from "node:assert/strict";
import test from "node:test";
import {
  cartsFromTools,
  latestCartStateFromTools,
  ordersFromTools,
  productPresentationFromTools,
  productsFromTools,
  uniqueToolCaptions,
  type ToolPartView,
} from "./tool-cards.ts";

test("extracts unique catalog products and compact Thai tool captions", () => {
  const parts: ToolPartView[] = [
    {
      type: "tool",
      name: "catalog-search",
      state: "complete",
      output: {
        count: 2,
        products: [
          {
            id: "cotton-bath-towel",
            sku: "HG-001",
            category: "home",
            nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
            nameEn: "Cotton bath towel",
            priceThb: "฿199.00",
            stock: 39,
          },
          {
            id: "cotton-bed-sheet",
            sku: "HG-002",
            category: "home",
            nameTh: "ผ้าปูที่นอนฝ้าย",
            nameEn: "Cotton bed sheet",
            priceThb: "฿690.00",
            stock: 12,
          },
        ],
      },
    },
    {
      type: "tool",
      name: "catalog-get",
      state: "complete",
      output: {
        ok: true,
        product: {
          id: "cotton-bath-towel",
          sku: "HG-001",
          category: "home",
          nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
          nameEn: "Cotton bath towel",
          priceThb: "฿199.00",
          stock: 39,
        },
      },
    },
    { type: "tool", name: "catalog-search", state: "streaming" },
  ];
  const products = productsFromTools(parts);
  assert.equal(products.length, 2);
  assert.equal(products[0]?.id, "cotton-bath-towel");
  assert.deepEqual(uniqueToolCaptions(parts), ["ค้นแคตตาล็อก", "ดูสินค้า", "กำลังค้นแคตตาล็อก"]);
});

test("extracts cart summaries and payment-link order cards", () => {
  const parts: ToolPartView[] = [
    {
      type: "tool",
      name: "cart-add",
      state: "complete",
      output: {
        items: [
          {
            productId: "cotton-bath-towel",
            nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
            nameEn: "Cotton bath towel",
            quantity: 1,
            lineTotalThb: "฿199.00",
          },
        ],
        subtotalThb: "฿199.00",
      },
    },
    {
      type: "tool",
      name: "create-order",
      state: "complete",
      output: {
        orderId: "ord_demo",
        status: "new",
        totalThb: "฿199.00",
        paymentUrl: "http://127.0.0.1:3000/pay/token",
      },
    },
    {
      type: "tool",
      name: "get-order-status",
      state: "complete",
      output: {
        orderId: "ord_demo",
        status: "paid",
        totalThb: "฿199.00",
        paidAtLocal: "25 Nov 2026, 16:00 (Asia/Bangkok)",
        timeZone: "Asia/Bangkok",
      },
    },
  ];
  const carts = cartsFromTools(parts);
  const orders = ordersFromTools(parts);
  assert.equal(carts[0]?.subtotalThb, "฿199.00");
  assert.equal(orders.length, 1);
  assert.equal(orders[0]?.status, "paid");
  assert.equal(orders[0]?.paymentUrl, "http://127.0.0.1:3000/pay/token");
  assert.equal(orders[0]?.paidAtLocal, "25 Nov 2026, 16:00 (Asia/Bangkok)");
});

test("classifies catalog-compare, multi-lookup compare intent, search shortlist, and single item without hardcoding", () => {
  const towel = {
    id: "cotton-bath-towel",
    sku: "HG-001",
    category: "home",
    nameTh: "ผ้าขนหนูอาบน้ำฝ้าย",
    nameEn: "Cotton bath towel",
    priceThb: "฿199.00",
    priceThbSatang: 19900,
    stock: 42,
  };
  const sheet = {
    id: "cotton-bed-sheet",
    sku: "HG-002",
    category: "home",
    nameTh: "ผ้าปูที่นอนฝ้าย",
    nameEn: "Cotton bed sheet",
    priceThb: "฿690.00",
    priceThbSatang: 69000,
    stock: 18,
  };
  const pillow = {
    id: "foam-pillow",
    sku: "HG-003",
    category: "home",
    nameTh: "หมอนโฟมกู้คืนรูป",
    nameEn: "Contoured foam pillow",
    priceThb: "฿390.00",
    priceThbSatang: 39000,
    stock: 27,
  };

  // Single catalog-search with multiple products and no compare intent is a shortlist, not a comparison.
  const searchShortlist = productPresentationFromTools([
    { type: "tool", name: "catalog-search", state: "complete", output: { count: 3, products: [towel, sheet, pillow] } },
  ], "มีของใช้ในบ้านอะไรบ้าง");
  assert.equal(searchShortlist.mode, "shortlist");
  assert.equal(searchShortlist.products.length, 3);

  // Explicit catalog-compare takes precedence and merges descriptions over earlier search hits.
  const explicitCompare = productPresentationFromTools([
    { type: "tool", name: "catalog-search", state: "complete", output: { count: 3, products: [towel, sheet, pillow] } },
    {
      type: "tool",
      name: "catalog-compare",
      state: "complete",
      output: {
        ok: true,
        products: [
          { ...towel, descriptionTh: "ผ้าขนหนูฝ้ายซับน้ำดี", descriptionEn: "Soft absorbent cotton towel." },
          { ...sheet, descriptionTh: "ผ้าปูที่นอนฝ้ายระบายอากาศดี", descriptionEn: "Breathable cotton sheet." },
        ],
      },
    },
  ]);
  assert.equal(explicitCompare.mode, "compare");
  assert.equal(explicitCompare.products.length, 2);
  assert.equal(explicitCompare.products[0]?.descriptionEn, "Soft absorbent cotton towel.");

  // Separate lookups or explicit comparison intent also produce a comparison for 2-4 items.
  const multiLookupCompare = productPresentationFromTools([
    { type: "tool", name: "catalog-search", state: "complete", output: { count: 1, products: [towel] } },
    { type: "tool", name: "catalog-search", state: "complete", output: { count: 1, products: [sheet] } },
  ], "ช่วยเทียบผ้าขนหนูกับผ้าปูที่นอนให้หน่อย");
  assert.equal(multiLookupCompare.mode, "compare");
  assert.equal(multiLookupCompare.products.length, 2);

  // Single product yields single mode.
  const single = productPresentationFromTools([
    { type: "tool", name: "catalog-get", state: "complete", output: { ok: true, product: towel } },
  ]);
  assert.equal(single.mode, "single");
});

test("tracks latest cart state across cart tools and resets on order creation", () => {
  const afterAdd = latestCartStateFromTools([
    {
      type: "tool",
      name: "cart-add",
      state: "complete",
      output: {
        items: [{ productId: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel", quantity: 2, lineTotalThb: "฿398.00" }],
        subtotalThb: "฿398.00",
        subtotalThbSatang: 39800,
      },
    },
  ]);
  assert.equal(afterAdd?.items[0]?.quantity, 2);
  assert.equal(afterAdd?.subtotalThbSatang, 39800);

  const afterOrder = latestCartStateFromTools([
    {
      type: "tool",
      name: "cart-add",
      state: "complete",
      output: {
        items: [{ productId: "cotton-bath-towel", nameTh: "ผ้าขนหนูอาบน้ำฝ้าย", nameEn: "Cotton bath towel", quantity: 1, lineTotalThb: "฿199.00" }],
        subtotalThb: "฿199.00",
      },
    },
    {
      type: "tool",
      name: "create-order",
      state: "complete",
      output: { orderId: "ord_123", status: "new", totalThb: "฿199.00" },
    },
  ]);
  assert.deepEqual(afterOrder, { items: [], subtotalThb: "฿0.00", subtotalThbSatang: 0 });
});
