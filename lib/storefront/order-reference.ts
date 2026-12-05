export function orderReference(orderId: string) {
  return `ORD-${orderId.slice(-6).toUpperCase()}`;
}
