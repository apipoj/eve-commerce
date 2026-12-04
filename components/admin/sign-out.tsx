"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
export const OWNER_CHAT_STORAGE_PREFIX = "eve-commerce-admin-chat:";
export function OwnerSignOut() {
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
    }} size="store" type="button" variant="store-outline">{pending ? "กำลังออกจากระบบ..." : "ยืนยันออกจากระบบ"}</Button>{error ? <p className="mt-2 text-sm text-destructive" role="alert">ออกจากระบบไม่ได้ กรุณาลองอีกครั้ง</p> : null}</div>;
}
