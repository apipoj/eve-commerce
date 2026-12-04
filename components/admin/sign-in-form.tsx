"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function OwnerSignInForm({ codeRequired }: { codeRequired: boolean; }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/demo-owner/sign-in", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessCode: String(form.get("accessCode") ?? "") }) });
      if (!response.ok) {
        setError(response.status === 429 ? "ลองหลายครั้งแล้ว กรุณารอ 5 นาที" : response.status === 404 ? "ยังไม่เปิดให้เข้าสู่ระบบเจ้าของร้าน" : "เข้าสู่ระบบไม่ได้ กรุณาตรวจรหัสแล้วลองอีกครั้ง");
      } else { window.location.assign("/admin"); }
    } catch { setError("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง / Connection failed"); }
    finally { setPending(false); }
  }
  return <form className="mt-6 space-y-4" onSubmit={submit}>
    {codeRequired ? <div>
      <label className="mb-2 block text-sm font-medium" htmlFor="accessCode">รหัสเข้าใช้งาน / Access code</label>
      <Input autoComplete="off" className="min-h-11 rounded-none border-ink bg-chalk text-base" disabled={pending} id="accessCode" maxLength={512} name="accessCode" required type="password" />
    </div> : null}
    <Button className="w-full whitespace-normal" disabled={pending} size="store" type="submit" variant="store">{pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบเจ้าของร้าน (เดโม)"}</Button>
    {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
  </form>;
}
