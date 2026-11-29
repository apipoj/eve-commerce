"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CartQuantityStepper({
  productId,
  productName,
  initialQuantity,
  maxStock,
}: {
  productId: string;
  productName: string;
  initialQuantity: number;
  maxStock: number;
}) {
  const maxQty = Math.max(1, maxStock);
  const [quantity, setQuantity] = useState(initialQuantity);

  useEffect(() => {
    setQuantity(initialQuantity);
  }, [initialQuantity]);

  return (
    <div
      aria-label={`จำนวนของ ${productName}`}
      className="inline-flex items-center border border-ink bg-paper"
      role="group"
    >
      <Button
        aria-label={`ลดจำนวน ${productName}`}
        className="size-11 border-0 border-r border-ink px-0"
        disabled={quantity <= 1}
        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
        size="none"
        type="button"
        variant="store-outline"
      >
        <Minus aria-hidden className="size-4" />
      </Button>
      <label className="sr-only" htmlFor={`qty-${productId}`}>
        จำนวนของ {productName}
      </label>
      <input
        aria-label={`จำนวนของ ${productName}`}
        className="h-11 w-12 [appearance:textfield] bg-paper text-center font-mono text-base font-semibold text-ink tabular-nums focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        id={`qty-${productId}`}
        inputMode="numeric"
        max={maxQty}
        min={1}
        name="quantity"
        onChange={(event) => {
          const parsed = Number.parseInt(event.target.value, 10);
          if (!Number.isNaN(parsed)) {
            setQuantity(Math.min(maxQty, Math.max(1, parsed)));
          }
        }}
        type="number"
        value={quantity}
      />
      <Button
        aria-label={`เพิ่มจำนวน ${productName}`}
        className="size-11 border-0 border-l border-ink px-0"
        disabled={quantity >= maxQty}
        onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
        size="none"
        type="button"
        variant="store-outline"
      >
        <Plus aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
