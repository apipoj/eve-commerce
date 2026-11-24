"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { addProductToCart } from "@/app/shop/actions";

export function AddToCartButton({ productId }: { productId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <Button
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setMessage(null);
          const result = await addProductToCart(productId, 1);
          setPending(false);
          setMessage(result.ok ? "Added to cart / ใส่ตะกร้าแล้ว" : result.message);
        }}
        type="button"
      >
        {pending ? "Adding…" : "ใส่ตะกร้า / Add to cart"}
      </Button>
      {message ? <p className="type-caption text-muted-foreground">{message}</p> : null}
    </div>
  );
}
