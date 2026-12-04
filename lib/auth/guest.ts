export const GUEST_COOKIE = "eve_commerce_guest";
export const DEMO_TENANT = "demo";

export function createGuestId() {
  return `guest:${crypto.randomUUID()}`;
}

export function parseGuestId(value: string | undefined) {
  if (!value) return undefined;
  if (value === "guest:demo") return value;
  if (
    /^guest:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    return value;
  }
  return undefined;
}

// Next.js percent-encodes cookie values when it sets them ("guest:" becomes
// "guest%3A"), so a raw Cookie header must be decoded before parsing. The eve
// channel reads the raw header on Vercel, where localDev() does not apply.
function decodeCookieValue(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

export function guestIdFromCookieHeader(header: string | null) {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === GUEST_COOKIE) return parseGuestId(decodeCookieValue(rest.join("=")));
  }
  return undefined;
}

export function guestCookieOptions() {
  return {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 180,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function getOrSetGuestId() {
  const { cookies } = await import("next/headers");
  const jar = await cookies();
  const existing = parseGuestId(jar.get(GUEST_COOKIE)?.value);
  if (existing) return existing;
  const id = createGuestId();
  jar.set(GUEST_COOKIE, id, guestCookieOptions());
  return id;
}
