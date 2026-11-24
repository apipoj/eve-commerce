export function formatThb(satang: number) {
  return new Intl.NumberFormat("th-TH", {
    currency: "THB",
    style: "currency",
  }).format(satang / 100);
}

export function bahtToSatang(baht: number) {
  return Math.round(baht * 100);
}
