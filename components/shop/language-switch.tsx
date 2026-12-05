"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/class-names";
import type { Locale } from "@/lib/i18n/locale";

const LABEL: Record<Locale, string> = { th: "TH", en: "EN" };
const NAME: Record<Locale, string> = { th: "ภาษาไทย", en: "English" };

const button =
  "inline-flex min-h-11 min-w-11 items-center justify-center px-2.5 text-sm font-semibold transition-colors";

/**
 * TH/EN switch. It posts to /lang, which saves the choice and returns to the same page
 * (query and token kept) in the other language. Wide screens show both languages with the
 * current one filled; phones show one button naming the other language.
 */
export function LanguageSwitch({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const fromRef = useRef<HTMLInputElement>(null);
  const other: Locale = locale === "en" ? "th" : "en";

  return (
    <form
      action="/lang"
      method="post"
      onSubmit={() => {
        // The address bar holds the query string, which usePathname leaves out.
        if (fromRef.current) fromRef.current.value = `${window.location.pathname}${window.location.search}`;
      }}
    >
      <input name="from" ref={fromRef} type="hidden" defaultValue={pathname} />
      <div
        aria-label={locale === "en" ? "Language" : "ภาษา"}
        className="hidden border border-ink/40 sm:inline-flex"
        role="group"
      >
        {(["th", "en"] as const).map((option) => {
          const active = option === locale;
          return active ? (
            <span
              aria-current="true"
              className={cn(button, "bg-ink text-paper")}
              key={option}
              lang={option}
              title={NAME[option]}
            >
              {LABEL[option]}
            </span>
          ) : (
            <button
              aria-label={NAME[option]}
              className={cn(button, "bg-chalk text-ink hover:bg-ink hover:text-paper")}
              key={option}
              lang={option}
              name="to"
              type="submit"
              value={option}
            >
              {LABEL[option]}
            </button>
          );
        })}
      </div>
      <button
        aria-label={NAME[other]}
        className={cn(button, "border border-ink/40 bg-chalk text-ink hover:bg-ink hover:text-paper sm:hidden")}
        lang={other}
        name="to"
        type="submit"
        value={other}
      >
        {LABEL[other]}
      </button>
    </form>
  );
}
