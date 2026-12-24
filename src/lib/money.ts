// All amounts are integers in kobo. 1 NGN = 100 kobo.

const formatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

export function naira(kobo: number) {
  return formatter.format(Math.round(kobo) / 100);
}

export function toKobo(nairaAmount: number | string) {
  const n = typeof nairaAmount === "string" ? Number(nairaAmount.replace(/[^\d.]/g, "")) : nairaAmount;
  return Math.round(n * 100);
}

export function percentOff(price: number, compareAt?: number | null) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
