// Pure locale helpers shared by proxy.ts, server components, client components and tests.
// Thai is the default language and lives at the plain URLs; English lives under /en.

export type Locale = "th" | "en";

export const LOCALES: readonly Locale[] = ["th", "en"];
export const DEFAULT_LOCALE: Locale = "th";
export const LOCALE_COOKIE = "eve_lang";
// Set by proxy.ts on every request it matches so server components can read the language.
export const LOCALE_HEADER = "x-eve-locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLocale(value: string | null | undefined): Locale | undefined {
  return value === "th" || value === "en" ? value : undefined;
}

/** Pick the Thai or English text. Both arguments are required, so a missing translation fails typecheck. */
export function tr<T>(locale: Locale, th: T, en: T): T {
  return locale === "en" ? en : th;
}

const EN_PREFIX = /^\/en(?=\/|\?|#|$)/;

/** Split "/en/shop?x=1" into its locale and the Thai-form path "/shop?x=1". */
export function splitLocalePath(path: string): { locale: Locale; path: string } {
  if (!EN_PREFIX.test(path)) return { locale: "th", path };
  const rest = path.replace(EN_PREFIX, "");
  return { locale: "en", path: rest.startsWith("/") ? rest : `/${rest}` };
}

/** Thai-form path to the path in the given language: "/shop" becomes "/en/shop" for English. */
export function localePath(locale: Locale, path: string): string {
  const { path: thaiPath } = splitLocalePath(path);
  if (locale === "th") return thaiPath;
  return thaiPath === "/" ? "/en" : `/en${thaiPath}`;
}

/** Paths that exist in both languages. Everything else (admin, api, eve, files) has one URL. */
const STOREFRONT_PATH = /^\/(shop|cart|pay|chat)(?=\/|\?|#|$)/;

export function isStorefrontPath(thaiPath: string): boolean {
  return STOREFRONT_PATH.test(thaiPath);
}

/**
 * Where the language switch goes. A same-site relative path only: an absolute or
 * protocol-relative target, or one with a backslash or control character, is refused.
 */
export function switchTarget(from: string | null | undefined, to: Locale): string {
  const fallback = localePath(to, "/shop");
  if (!from || !from.startsWith("/") || from.startsWith("//") || /[\\\u0000-\u001f]/.test(from)) return fallback;
  const { path } = splitLocalePath(from);
  if (path === "/") return fallback;
  if (path === "/admin" || path.startsWith("/admin/") || path.startsWith("/admin?")) return path;
  if (!isStorefrontPath(path)) return fallback;
  return localePath(to, path);
}

type Weighted = { tag: string; q: number; order: number };

function parseAcceptLanguage(header: string): Weighted[] {
  return header
    .split(",")
    .map((part, order) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => /^\s*q=([0-9.]+)\s*$/i.exec(p)?.[1]).find((v) => v !== undefined);
      const weight = q === undefined ? 1 : Number(q);
      return { tag: tag.trim().toLowerCase(), q: Number.isFinite(weight) ? weight : 0, order };
    })
    .filter((entry) => entry.tag !== "" && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.order - b.order);
}

/**
 * The top-weighted tag decides: th or th-* is Thai, any other language is English.
 * A missing header or a bare * is no preference.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale | undefined {
  if (!acceptLanguage) return undefined;
  const top = parseAcceptLanguage(acceptLanguage)[0];
  if (!top || top.tag === "*") return undefined;
  return top.tag === "th" || top.tag.startsWith("th-") ? "th" : "en";
}

const CRAWLER_AGENT =
  /googlebot|bingbot|duckduckbot|baiduspider|yandex|slurp|applebot|gptbot|chatgpt-user|oai-searchbot|claudebot|claude-user|claude-searchbot|perplexitybot|perplexity-user|ccbot|bytespider|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|embedly|\bbot\b|crawler|spider/i;

export function isCrawlerAgent(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && CRAWLER_AGENT.test(userAgent));
}

export type DetectionInput = {
  method: string;
  /** Pathname as requested, such as "/shop/cotton-bath-towel" or "/en/cart". */
  pathname: string;
  search: string;
  acceptLanguage: string | null | undefined;
  cookieLocale: string | null | undefined;
  userAgent: string | null | undefined;
  /** True for Next prefetch and RSC requests, which must never be redirected. */
  isPrefetchOrRsc: boolean;
};

/**
 * A Thai storefront page load that should move to its English twin, or undefined.
 * /en links are never moved, and only Thai URLs follow the saved choice or the browser.
 */
export function detectionRedirect(input: DetectionInput): string | undefined {
  if (input.method !== "GET" && input.method !== "HEAD") return undefined;
  if (input.isPrefetchOrRsc) return undefined;
  if (!isStorefrontPath(input.pathname)) return undefined;
  if (isCrawlerAgent(input.userAgent)) return undefined;
  const saved = parseLocale(input.cookieLocale);
  const wanted = saved ?? negotiateLocale(input.acceptLanguage);
  if (wanted !== "en") return undefined;
  return `${localePath("en", input.pathname)}${input.search}`;
}

/** Language for /admin, which has one URL: the saved choice, else the browser, else Thai. */
export function adminLocale(cookieLocale: string | null | undefined, acceptLanguage: string | null | undefined): Locale {
  return parseLocale(cookieLocale) ?? negotiateLocale(acceptLanguage) ?? DEFAULT_LOCALE;
}

/** Language of a request path: /en/... is English; other paths take the fallback. */
export function pathLocale(pathname: string, fallback: Locale = DEFAULT_LOCALE): Locale {
  return EN_PREFIX.test(pathname) ? "en" : fallback;
}

export function htmlLang(locale: Locale): string {
  return locale;
}

export function openGraphLocale(locale: Locale): string {
  return locale === "en" ? "en_US" : "th_TH";
}
