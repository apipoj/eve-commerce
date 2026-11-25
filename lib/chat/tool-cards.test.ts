import assert from "node:assert/strict";
import test from "node:test";
import {
  cartsFromTools,
  ordersFromTools,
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
  assert.deepEqual(uniqueToolCaptions(parts), ["ค้นแค็ตตาล็อก", "ดูสินค้า", "กำลังค้นแค็ตตาล็อก"]);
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
