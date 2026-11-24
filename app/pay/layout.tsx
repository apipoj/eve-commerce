import type { ReactNode } from "react";
import { ShopShell } from "@/components/shop/shop-shell";

export default function PayLayout({ children }: { children: ReactNode }) {
  return <ShopShell>{children}</ShopShell>;
}
