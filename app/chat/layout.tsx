import type { ReactNode } from "react";
import { ShopShell } from "@/components/shop/shop-shell";

export default function ChatLayout({ children }: { children: ReactNode }) {
  return <ShopShell footerVariant="none">{children}</ShopShell>;
}
