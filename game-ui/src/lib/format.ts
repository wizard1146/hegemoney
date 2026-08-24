/**
 * Shared number formatting for the three dollar-denominated stats
 * (Capital, Overhead, Networth) -- everything else (AUM, Edge, Reputation,
 * TAM) stays a plain count, not a currency figure.
 */

/** 12,400 -> "12.4K". No currency symbol -- compose with formatMoney*() below when needed. */
export function formatCompact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

/** 12345.6 -> "$12,346". */
export function formatMoney(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

/** 12400 -> "$12.4K". */
export function formatMoneyCompact(n: number): string {
  return `$${formatCompact(n)}`;
}
