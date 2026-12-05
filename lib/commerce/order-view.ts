import { formatThb } from "../catalog/money.ts";
import { toIsoString } from "../json/plain-json.ts";
import { formatShopDateTime, SHOP_TIME_ZONE } from "./shop-time.ts";
import type { OrderStatus } from "../db/schema/commerce.ts";

export type OrderViewRow = {
  id: string;
  status: OrderStatus;
  totalThbSatang: number;
  createdAt: Date | string;
  paidAt: Date | string | null;
  fulfilledAt?: Date | string | null;
  cancelledAt?: Date | string | null;
};

export type OrderItemViewRow = {
  productId: string;
  sku: string;
  nameTh: string;
  nameEn: string;
  quantity: number;
  unitPriceThbSatang: number;
  lineTotalThbSatang: number;
};

export function presentOrderListItem(order: OrderViewRow) {
  return {
    orderId: order.id,
    status: order.status,
    paid: order.status === "paid" || order.status === "fulfilled",
    shipped: order.status === "fulfilled",
    payable: order.status === "new",
    fulfilledAt: toIsoString(order.fulfilledAt),
    cancelledAt: toIsoString(order.cancelledAt),
    totalThb: formatThb(order.totalThbSatang),
    createdAt: toIsoString(order.createdAt),
    createdAtLocal: formatShopDateTime(order.createdAt),
    paidAt: toIsoString(order.paidAt),
    paidAtLocal: formatShopDateTime(order.paidAt),
    timeZone: SHOP_TIME_ZONE,
  };
}

export function presentOrderStatus(
  order: OrderViewRow & { deliveryAddress: string; items: readonly OrderItemViewRow[] },
) {
  return {
    orderId: order.id,
    status: order.status,
    paid: order.status === "paid" || order.status === "fulfilled",
    shipped: order.status === "fulfilled",
    payable: order.status === "new",
    fulfilledAt: toIsoString(order.fulfilledAt),
    cancelledAt: toIsoString(order.cancelledAt),
    totalThb: formatThb(order.totalThbSatang),
    deliveryAddress: order.deliveryAddress,
    createdAt: toIsoString(order.createdAt),
    createdAtLocal: formatShopDateTime(order.createdAt),
    paidAt: toIsoString(order.paidAt),
    paidAtLocal: formatShopDateTime(order.paidAt),
    timeZone: SHOP_TIME_ZONE,
    items: order.items.map((item) => ({
      productId: item.productId,
      sku: item.sku,
      nameTh: item.nameTh,
      nameEn: item.nameEn,
      quantity: item.quantity,
      unitPriceThb: formatThb(item.unitPriceThbSatang),
      lineTotalThb: formatThb(item.lineTotalThbSatang),
    })),
  };
}
