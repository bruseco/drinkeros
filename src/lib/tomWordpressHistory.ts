export type WordpressTomSale = {
  item_id: string; order_id: string; order_date: string; product_id: string;
  product_name: string; amount_cents: number;
};
export type WordpressTomAllocation = {
  product_id: string; numerator: number | null; denominator: number | null;
  basis: string; needs_review: boolean;
};
export function summarizeWordpressTom(sales: WordpressTomSale[], allocations: WordpressTomAllocation[]) {
  const weights = new Map(allocations.map(a => [a.product_id, a]));
  const seen = new Set<string>();
  const months = new Map<string, {
    month: string; gross_cents: number; allocated_cents: number; unresolved: number;
    needs_review: boolean; lines: (WordpressTomSale & { allocated_cents: number | null; commission_cents: number | null; allocation?: WordpressTomAllocation })[];
  }>();
  for (const sale of sales) {
    if (seen.has(sale.item_id)) throw Error('Item do WordPress repetido.');
    seen.add(sale.item_id);
    if (!Number.isSafeInteger(sale.amount_cents) || sale.amount_cents < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(sale.order_date)) throw Error('Venda histórica inválida.');
    // Oferta histórica Pacote Drinkeros 2025: não inclui cursos do Tom.
    // Preserve os registros brutos para auditoria, sem incluí-los no repasse.
    if (sale.product_id === '87452') continue;
    const allocation = weights.get(sale.product_id);
    const n = allocation?.numerator, d = allocation?.denominator;
    const valid = Number.isSafeInteger(n) && Number.isSafeInteger(d) && n! > 0 && d! >= n!;
    const allocated = valid ? Math.round(sale.amount_cents * n! / d!) : null;
    const month = sale.order_date.slice(0, 7);
    const entry = months.get(month) ?? { month, gross_cents: 0, allocated_cents: 0, unresolved: 0, needs_review: false, lines: [] };
    entry.gross_cents += sale.amount_cents;
    if (allocated == null) entry.unresolved++;
    else entry.allocated_cents += allocated;
    entry.needs_review ||= !valid || allocation!.needs_review;
    const tax = allocated == null ? null : Math.round(allocated * 7 / 100);
    entry.lines.push({ ...sale, allocated_cents: allocated, commission_cents: allocated == null ? null : Math.round((allocated - tax!) * 15 / 100), allocation });
    months.set(month, entry);
  }
  return [...months.values()].sort((a,b) => a.month.localeCompare(b.month)).map(m => ({
    ...m, tax_cents: Math.round(m.allocated_cents * 7 / 100),
    commission_cents: m.unresolved ? null : Math.round((m.allocated_cents - Math.round(m.allocated_cents * 7 / 100)) * 15 / 100),
    orders: new Set(m.lines.map(l => l.order_id)).size,
    lines: m.lines.sort((a,b) => a.order_date.localeCompare(b.order_date) || a.item_id.localeCompare(b.item_id)),
  }));
}
