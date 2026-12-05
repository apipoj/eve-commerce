import { headers } from "next/headers";
import { LOCALE_HEADER, parseLocale, type Locale } from "./locale.ts";

/** Language of the current request. proxy.ts sets the header on every route that uses it. */
export async function getLocale(): Promise<Locale> {
  return parseLocale((await headers()).get(LOCALE_HEADER)) ?? "th";
}
