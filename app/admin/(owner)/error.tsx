"use client";
import { Button } from "@/components/ui/button";
export default function AdminError({ reset }: { reset: () => void; }) {
  return <main className="mx-auto max-w-2xl p-6" id="admin-main">
    <h1 className="font-display text-2xl font-bold">อ่านข้อมูลร้านไม่ได้</h1>
    <p className="mt-3 text-base text-soot" role="alert">กรุณาลองอีกครั้ง / Store data is unavailable. Please try again.</p>
    <Button className="mt-5" onClick={reset} size="store" type="button" variant="store">ลองอีกครั้ง / Try again</Button>
  </main>;
}
