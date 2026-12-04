import assert from "node:assert/strict";
import test from "node:test";
import { guestIdFromCookieHeader } from "./guest.ts";

const id = "guest:5f59a6a2-1c3d-4e5f-8a9b-0c1d2e3f4a5b";

test("reads a raw guest cookie", () => {
  assert.equal(guestIdFromCookieHeader(`a=1; eve_commerce_guest=${id}`), id);
});

test("reads the percent-encoded guest cookie that Next.js sets", () => {
  assert.equal(guestIdFromCookieHeader(`eve_commerce_guest=${encodeURIComponent(id)}; _vercel_jwt=x`), id);
});

test("rejects malformed or badly encoded guest cookies", () => {
  assert.equal(guestIdFromCookieHeader("eve_commerce_guest=guest%3Anot-a-uuid"), undefined);
  assert.equal(guestIdFromCookieHeader("eve_commerce_guest=%E0%A4%A"), undefined);
  assert.equal(guestIdFromCookieHeader(null), undefined);
});
