export function chatErrorCopy(error: unknown) {
  const detail = typeof error === "object" && error !== null ? error : {};
  const status = "status" in detail ? detail.status : "statusCode" in detail ? detail.statusCode : undefined;
  const code = "code" in detail ? detail.code : undefined;
  const message = "message" in detail ? String(detail.message) : typeof error === "string" ? error : "";

  if (status === 429 || /\b429\b|rate.limit|too many requests/i.test(message)) {
    return "มีคนใช้แชทพร้อมกันมาก ลองส่งอีกครั้งในอีกสักครู่";
  }
  if (
    status === 401 || status === 403 || code === "eve_production_auth_not_configured" ||
    /\b(?:401|403)\b|unauthori[sz]ed|forbidden|not configured|unconfigured/i.test(message)
  ) {
    return "ตอนนี้แชทยังใช้งานไม่ได้ ลองส่งอีกครั้งภายหลัง";
  }
  if (/network|failed to fetch|fetch failed|load failed|connection|disconnected|offline|timeout/i.test(message)) {
    return "เชื่อมต่อแชทไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองส่งอีกครั้ง";
  }
  return "ส่งข้อความไม่สำเร็จ ลองส่งอีกครั้ง";
}

export function cartErrorCopy(error: string) {
  switch (error) {
    case "INVALID_ADDRESS":
    case "Please provide a delivery address.":
      return "กรุณากรอกที่อยู่จัดส่ง";
    case "EMPTY_CART":
    case "The cart is empty.":
      return "เพิ่มสินค้าลงตะกร้าก่อนสร้างออเดอร์";
    case "INVALID_QUANTITY":
      return "กรุณาตรวจสอบจำนวนสินค้าในตะกร้า";
    case "NOT_FOUND":
      return "ไม่พบสินค้า กรุณาตรวจสอบตะกร้า";
    default:
      if (error === "INSUFFICIENT_STOCK" || /^Only \d+ of .+ remain in stock\.$/.test(error)) {
        return "สินค้าเหลือไม่พอกับจำนวนที่เลือก กรุณาตรวจสอบตะกร้า";
      }
      return "สร้างออเดอร์ไม่ได้ กรุณาตรวจสอบตะกร้าแล้วลองอีกครั้ง";
  }
}

export function paymentErrorCopy(code: string) {
  if (code === "EXPIRED_LINK") return "ลิงก์หมดอายุแล้ว ขอให้ร้านออกลิงก์ใหม่ในแชท";
  if (code === "NOT_FOUND") return "ไม่พบออเดอร์สำหรับลิงก์นี้ ขอลิงก์ใหม่จากร้านในแชท";
  return "ตรวจสอบลิงก์หรือขอลิงก์ใหม่จากร้านในแชท";
}
