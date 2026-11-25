"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { addProductToCart } from "@/app/shop/actions";

export function AddToCartButton({
  productId,
  disabled = false,
}: {
  productId: string;
  disabled?: boolean;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="mt-10 border border-rule bg-chalk">
      <div className="flex items-center justify-between border-b border-rule px-5 py-3">
        <div className="label-mono text-ink">/ ADD TO ORDER</div>
        <div className="label-mono text-graphite">QTY · 1</div>
      </div>
      <div className="space-y-4 p-5">
        <Button
          className="w-full"
          disabled={disabled || pending}
          onClick={async () => {
            setPending(true);
            setMessage(null);
            const result = await addProductToCart(productId, 1);
            setPending(false);
            setMessage(result.ok ? "ใส่ตะกร้าแล้ว" : result.message);
          }}
          size="store"
          type="button"
          variant="store"
        >
          {pending ? "กำลังใส่ตะกร้า" : disabled ? "หมดสต็อก" : "เพิ่มลงตะกร้า →"}
        </Button>
        {message ? <p className="text-sm text-graphite">{message}</p> : null}
      </div>
    </div>
  );
}
