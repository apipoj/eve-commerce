import type { Locale } from "../i18n/locale.ts";

// Sent as eve clientContext on every Web Chat turn. The page sets the reply language for the
// whole conversation, so a Thai message typed on /en/chat still gets an English reply.
export function shopperLanguageClientContext(locale: Locale) {
  return {
    pageLanguage: locale,
    languageInstruction:
      locale === "en"
        ? "The shopper is on the English storefront. Reply in English on every turn, even when they write in Thai. Use the English product names. Keep prices in THB. Write storefront links with the /en prefix, for example /en/shop/cotton-bath-towel."
        : "ผู้ซื้อกำลังใช้หน้าร้านภาษาไทย ตอบเป็นภาษาไทยทุกครั้ง แม้ผู้ซื้อจะพิมพ์เป็นภาษาอังกฤษ (Reply in Thai on every turn, even when they write in English.) ราคาเป็นบาท (THB) เสมอ",
  };
}

// eve accepts a flat JSON object as clientContext; every value the shopper chat sends is a string.
/** Owner chat counterpart: the admin page language sets the reply language on every turn. */
export function ownerLanguageClientContext(locale: Locale) {
  return {
    pageLanguage: locale,
    languageInstruction:
      locale === "en"
        ? "The owner is using the English admin. Reply in English on every turn, even when they write in Thai. Prices are whole baht with the ฿ sign."
        : "เจ้าของร้านใช้หน้าจัดการภาษาไทย ตอบเป็นภาษาไทยทุกครั้ง แม้จะพิมพ์เป็นภาษาอังกฤษ (Reply in Thai on every turn.)",
  };
}

type ContextObject = Record<string, string>;

/** Existing client context plus the page language, and the viewed product when there is one. */
export function mergeClientContext(
  existing: unknown,
  locale: Locale,
  product?: ContextObject,
): ContextObject {
  const base = typeof existing === "object" && existing && !Array.isArray(existing) ? (existing as ContextObject) : {};
  return { ...base, ...shopperLanguageClientContext(locale), ...(product ?? {}) };
}
