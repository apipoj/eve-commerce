import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, parseLocale, switchTarget } from "@/lib/i18n/locale";

// The TH/EN switch posts here. Only this handler writes the language cookie, so link
// prefetching can never change the saved choice.
export async function POST(request: Request) {
  const form = await request.formData();
  const to = parseLocale(String(form.get("to") ?? ""));
  if (!to) return new Response("Unknown language", { status: 400 });
  const location = switchTarget(String(form.get("from") ?? ""), to);
  const secure = new URL(request.url).protocol === "https:";
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Set-Cookie": `${LOCALE_COOKIE}=${to}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`,
      "Cache-Control": "no-store",
    },
  });
}
