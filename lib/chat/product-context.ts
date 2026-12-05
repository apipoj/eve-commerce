export type ShopperProductContext = {
  id: string;
  nameTh: string;
  nameEn: string;
};

// Sent as eve clientContext on every turn while /chat?product= is in view,
// including typed messages that only say "สินค้านี้" or "this product".
export function shopperProductClientContext(product: ShopperProductContext) {
  return {
    productId: product.id,
    nameTh: product.nameTh,
    nameEn: product.nameEn,
    instruction:
      `The shopper is viewing this catalog product now. When they say สินค้านี้, ชิ้นนี้, ของชิ้นนี้, this product, or this item, they mean ${product.nameTh} / ${product.nameEn} (id ${product.id}). Look it up with catalog-get using that id. Do not ask which product they mean, unless they name a different product.`,
  };
}
