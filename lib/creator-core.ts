// Amounts are whole MWK. Basis points avoid floating point percentage input.
export function commissionAmount(subtotal: number, bps: number): number {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0 || subtotal > 2147483647 || !Number.isInteger(bps) || bps < 0 || bps > 10000) throw new Error("Invalid commission terms");
  return Math.floor((subtotal * bps + 5000) / 10000);
}
export const confirmedSalesStatuses = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;
