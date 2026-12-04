import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ShopShell } from "@/components/shop/shop-shell";
import { siteIndexable } from "@/lib/environment/indexing";
import { storefrontRobots } from "@/lib/storefront/seo";

export const metadata: Metadata = {
  robots: storefrontRobots(siteIndexable()),
};

export default function ShopLayout({ children }: { children: ReactNode }) {
  return <ShopShell>{children}</ShopShell>;
}
