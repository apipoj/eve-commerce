import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createGuestId, GUEST_COOKIE, guestCookieOptions, parseGuestId } from "@/lib/auth/guest";

export function middleware(request: NextRequest) {
  if (parseGuestId(request.cookies.get(GUEST_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const response = NextResponse.next();
  response.cookies.set(GUEST_COOKIE, createGuestId(), guestCookieOptions());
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
  ],
};
