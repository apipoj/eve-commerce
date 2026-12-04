import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createGuestId, GUEST_COOKIE, guestCookieOptions, parseGuestId } from "@/lib/auth/guest";
import {
  adminLocale,
  detectionRedirect,
  isStorefrontPath,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  pathLocale,
  splitLocalePath,
} from "@/lib/i18n/locale";

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const acceptLanguage = request.headers.get("accept-language");

  const target = detectionRedirect({
    method: request.method,
    pathname,
    search,
    acceptLanguage,
    cookieLocale,
    userAgent: request.headers.get("user-agent"),
    isPrefetchOrRsc:
      request.headers.has("next-router-prefetch") ||
      request.headers.has("rsc") ||
      request.headers.has("next-router-segment-prefetch") ||
      request.nextUrl.searchParams.has("_rsc") ||
      request.headers.get("purpose") === "prefetch" ||
      request.headers.get("sec-purpose")?.includes("prefetch") === true,
  });
  if (target) {
    const response = NextResponse.redirect(new URL(target, request.url), 307);
    response.headers.set("Vary", "Accept-Language, Cookie");
    return response;
  }

  // The proxy owns this header: a value sent by the client is always overwritten.
  const locale = isAdminPath(pathname) ? adminLocale(cookieLocale, acceptLanguage) : pathLocale(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  const response = NextResponse.next({ request: { headers: requestHeaders } });

  const thaiForm = splitLocalePath(pathname).path;
  if (isStorefrontPath(thaiForm) || pathname.startsWith("/eve/")) {
    // Thai storefront URLs vary by browser language and saved choice.
    if (isStorefrontPath(thaiForm) && locale === "th") response.headers.set("Vary", "Accept-Language, Cookie");
    if (!parseGuestId(request.cookies.get(GUEST_COOKIE)?.value)) {
      response.cookies.set(GUEST_COOKIE, createGuestId(), guestCookieOptions());
    }
  }
  return response;
}

export const config = {
  matcher: [
    "/shop",
    "/shop/:path*",
    "/cart",
    "/cart/:path*",
    "/pay",
    "/pay/:path*",
    "/chat",
    "/chat/:path*",
    "/eve/:path*",
    "/en",
    "/en/:path*",
    "/admin",
    "/admin/:path*",
  ],
};
