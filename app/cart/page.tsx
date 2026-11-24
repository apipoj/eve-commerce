import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getOrSetGuestId } from "@/lib/auth/guest";
import { formatThb } from "@/lib/catalog/money";
import { appCheckout } from "@/lib/commerce/app-checkout";
import { createOrderAction, updateCartItemAction } from "./actions";

export const metadata = {
  title: "Cart",
  description: "Review your demo cart and create a mock order.",
};

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const shopperId = await getOrSetGuestId();
  const { error } = await searchParams;
  const cart = await appCheckout().getCart(shopperId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="type-page-title">ตะกร้า / Cart</h1>
        <p className="type-body mt-2 text-muted-foreground">
          สินค้าจะถูกจองสต็อกเมื่อสร้างออเดอร์ การชำระเงินเป็นแบบทดลองเท่านั้น
        </p>
      </div>

      {error ? (
        <p className="type-body text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      {cart.items.length === 0 ? (
        <p className="type-body">
          ตะกร้าว่าง / Your cart is empty.{" "}
          <Link className="underline" href="/shop">
            Browse the shop
          </Link>
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {cart.items.map((item) => (
              <li className="flex flex-col gap-2 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between" key={item.productId}>
                <div>
                  <Link className="type-card-title" href={`/shop/${item.productId}`}>
                    {item.nameTh}
                  </Link>
                  <p className="type-supporting-body text-muted-foreground">{item.nameEn}</p>
                  <p className="type-caption">{formatThb(item.priceThbSatang)} · stock {item.stock}</p>
                </div>
                <form action={updateCartItemAction} className="flex items-center gap-2">
                  <input name="productId" type="hidden" value={item.productId} />
                  <Input
                    aria-label={`Quantity for ${item.nameEn}`}
                    className="w-20"
                    defaultValue={String(item.quantity)}
                    min={0}
                    name="quantity"
                    type="number"
                  />
                  <Button type="submit" variant="outline">
                    Update
                  </Button>
                </form>
              </li>
            ))}
          </ul>
          <p className="type-section-title">รวม / Subtotal: {formatThb(cart.subtotalThbSatang)}</p>
          <form action={createOrderAction} className="flex max-w-lg flex-col gap-3">
            <label className="type-label" htmlFor="deliveryAddress">
              ที่อยู่จัดส่ง / Delivery address
            </label>
            <Input
              id="deliveryAddress"
              name="deliveryAddress"
              placeholder="123 Demo Street, Bangkok 10110"
              required
            />
            <Button type="submit">สร้างออเดอร์และไปหน้าชำระเงินทดลอง / Place order</Button>
          </form>
        </>
      )}
    </div>
  );
}
