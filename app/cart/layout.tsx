import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopShell } from "@/components/shop/shop-shell";
import { NOINDEX } from "@/lib/storefront/seo";

export const metadata: Metadata = { robots: NOINDEX };

export default function CartLayout({ children }: { children: ReactNode }) {
  return <ShopShell footerVariant="compact">{children}</ShopShell>;
}
