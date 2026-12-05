"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
export const OWNER_CHAT_STORAGE_PREFIX = "eve-commerce-admin-chat:";
export function OwnerSignOut({ locale = "th" }: { locale?: "th" | "en" }) {
  const en = locale === "en";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  return <div>
    <Button disabled={pending} onClick={async () => {
      setPending(true); setError(false);
      try {
        const result = await authClient.signOut();
        if (result.error) throw new Error("Sign out failed");
        try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(OWNER_CHAT_STORAGE_PREFIX)) sessionStorage.removeItem(key); } catch { /* Storage may be disabled by the browser. */ }
        window.location.assign("/admin/sign-in");
      } catch { setError(true); setPending(false); }
    }} className="h-11 min-h-11 px-1 text-sm font-semibold text-ink underline underline-offset-4" type="button" variant="link">{pending ? (en ? "Signing out..." : "กำลังออกจากระบบ...") : (en ? "Sign out" : "ออกจากระบบ")}</Button>{error ? <p className="mt-2 text-sm text-destructive" role="alert">{en ? "Could not sign out. Please try again." : "ออกจากระบบไม่ได้ กรุณาลองอีกครั้ง"}</p> : null}</div>;
}
