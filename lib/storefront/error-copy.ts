import type { Locale } from "../i18n/locale.ts";

export function chatErrorCopy(error: unknown, locale: Locale = "th") {
  const en = locale === "en";
  const detail = typeof error === "object" && error !== null ? error : {};
  const status = "status" in detail ? detail.status : "statusCode" in detail ? detail.statusCode : undefined;
  const code = "code" in detail ? detail.code : undefined;
  const message = "message" in detail ? String(detail.message) : typeof error === "string" ? error : "";

  if (status === 429 || /\b429\b|rate.limit|too many requests/i.test(message)) {
    return en ? "Many people are using the chat right now. Please try again in a moment." : "มีคนใช้แชทพร้อมกันมาก ลองส่งอีกครั้งในอีกสักครู่";
  }
  if (
    status === 401 || status === 403 || code === "eve_production_auth_not_configured" ||
    /\b(?:401|403)\b|unauthori[sz]ed|forbidden|not configured|unconfigured/i.test(message)
  ) {
    return en ? "The chat is not available right now. Please try again later." : "ตอนนี้แชทยังใช้งานไม่ได้ ลองส่งอีกครั้งภายหลัง";
  }
  if (/network|failed to fetch|fetch failed|load failed|connection|disconnected|offline|timeout/i.test(message)) {
    return en ? "Could not reach the chat. Check your connection and try again." : "เชื่อมต่อแชทไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองส่งอีกครั้ง";
  }
  return en ? "The message did not send. Please try again." : "ส่งข้อความไม่สำเร็จ ลองส่งอีกครั้ง";
}

export function cartErrorCopy(error: string, locale: Locale = "th") {
  const en = locale === "en";
  switch (error) {
    case "CART_UPDATE_FAILED":
      return en ? "Could not confirm the cart update. Check your cart and try again." : "ยืนยันการอัปเดตตะกร้าไม่ได้ ตรวจสอบตะกร้าแล้วลองอีกครั้ง";
    case "INVALID_ADDRESS":
    case "Please provide a delivery address.":
      return en ? "Please enter a delivery address." : "กรุณากรอกที่อยู่จัดส่ง";
    case "EMPTY_CART":
    case "The cart is empty.":
      return en ? "Add something to your cart before placing an order." : "เพิ่มสินค้าลงตะกร้าก่อนสร้างออเดอร์";
    case "INVALID_QUANTITY":
      return en ? "Please check the quantities in your cart." : "กรุณาตรวจสอบจำนวนสินค้าในตะกร้า";
    case "NOT_FOUND":
      return en ? "We could not find that product. Please check your cart." : "ไม่พบสินค้า กรุณาตรวจสอบตะกร้า";
    default:
      if (error === "INSUFFICIENT_STOCK" || /^Only \d+ of .+ remain in stock\.$/.test(error)) {
        return en ? "There is not enough stock for that quantity. Please check your cart." : "สินค้าเหลือไม่พอกับจำนวนที่เลือก กรุณาตรวจสอบตะกร้า";
      }
      return en ? "The order could not be created. Check your cart and try again." : "สร้างออเดอร์ไม่ได้ กรุณาตรวจสอบตะกร้าแล้วลองอีกครั้ง";
  }
}

export function paymentErrorCopy(code: string, locale: Locale = "th") {
  const en = locale === "en";
  if (code === "EXPIRED_LINK") return en ? "This link has expired. Ask the store for a new one in the chat." : "ลิงก์หมดอายุแล้ว ขอให้ร้านออกลิงก์ใหม่ในแชท";
  if (code === "NOT_FOUND") return en ? "No order matches this link. Ask the store for a new one in the chat." : "ไม่พบออเดอร์สำหรับลิงก์นี้ ขอลิงก์ใหม่จากร้านในแชท";
  return en ? "Check the link, or ask the store for a new one in the chat." : "ตรวจสอบลิงก์หรือขอลิงก์ใหม่จากร้านในแชท";
}
