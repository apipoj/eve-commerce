"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/locale";

// error.tsx is a client boundary that cannot read request headers, so the owner layout hands it
// the admin language through this context.
const AdminLocaleContext = createContext<Locale>("th");

export function AdminLocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <AdminLocaleContext.Provider value={locale}>{children}</AdminLocaleContext.Provider>;
}

export function useAdminLocale() {
  return useContext(AdminLocaleContext);
}
