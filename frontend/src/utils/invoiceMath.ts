export type VatMode = 'none' | 'included' | 'on_top' | string;

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function netPriceFromGross(grossPrice: number, vatRate: number): number {
  if (!Number.isFinite(grossPrice)) return 0;
  return roundMoney(grossPrice / (1 + vatRate));
}

export type InvoiceTotals = {
  subtotal: number;
  vatAmount: number;
  total: number;
};

export function calcTotalsBySubtotal(subtotalRaw: number, vatMode: VatMode, vatRate: number): InvoiceTotals {
  const subtotal = roundMoney(Number.isFinite(subtotalRaw) ? subtotalRaw : 0);

  if (vatMode === 'on_top') {
    const vatAmount = roundMoney(subtotal * vatRate);
    return { subtotal, vatAmount, total: roundMoney(subtotal + vatAmount) };
  }

  if (vatMode === 'included') {
    const vatAmount = roundMoney(subtotal - subtotal / (1 + vatRate));
    return { subtotal, vatAmount, total: subtotal };
  }

  return { subtotal, vatAmount: 0, total: subtotal };
}

export function calcTotalsByItems<T extends { sum: number }>(items: T[], vatMode: VatMode, vatRate: number): InvoiceTotals {
  const subtotal = (items || []).reduce((acc, item) => {
    const sum = Number(item?.sum);
    return acc + (Number.isFinite(sum) ? sum : 0);
  }, 0);

  return calcTotalsBySubtotal(subtotal, vatMode, vatRate);
}
