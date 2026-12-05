import assert from "node:assert/strict";
import { test } from "node:test";
import { cartErrorCopy, chatErrorCopy, paymentErrorCopy } from "./error-copy.ts";

test("classifies chat failures without exposing technical details", () => {
  assert.equal(chatErrorCopy(new TypeError("Failed to fetch")), "เชื่อมต่อแชทไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองส่งอีกครั้ง");
  assert.equal(chatErrorCopy(new Error("HTTP 429: private detail")), "มีคนใช้แชทพร้อมกันมาก ลองส่งอีกครั้งในอีกสักครู่");
  for (const error of [
    { status: 401 },
    { status: 503, code: "eve_production_auth_not_configured" },
    new Error("Gateway not configured"),
  ]) {
    assert.equal(chatErrorCopy(error), "ตอนนี้แชทยังใช้งานไม่ได้ ลองส่งอีกครั้งภายหลัง");
  }
  assert.equal(chatErrorCopy(new Error("private detail")), "ส่งข้อความไม่สำเร็จ ลองส่งอีกครั้ง");
});

test("maps cart codes and existing redirect messages to fixed copy", () => {
  assert.equal(cartErrorCopy("INVALID_ADDRESS"), "กรุณากรอกที่อยู่จัดส่ง");
  assert.equal(cartErrorCopy("The cart is empty."), "เพิ่มสินค้าลงตะกร้าก่อนสร้างออเดอร์");
  assert.equal(cartErrorCopy("Only 3 of Cotton Bath Towel remain in stock."), "สินค้าเหลือไม่พอกับจำนวนที่เลือก กรุณาตรวจสอบตะกร้า");
  assert.equal(cartErrorCopy("private detail"), "สร้างออเดอร์ไม่ได้ กรุณาตรวจสอบตะกร้าแล้วลองอีกครั้ง");
});

test("distinguishes expired payment links and keeps other failures private", () => {
  assert.equal(paymentErrorCopy("EXPIRED_LINK"), "ลิงก์หมดอายุแล้ว ขอให้ร้านออกลิงก์ใหม่ในแชท");
  assert.equal(paymentErrorCopy("private detail"), "ตรวจสอบลิงก์หรือขอลิงก์ใหม่จากร้านในแชท");
});
