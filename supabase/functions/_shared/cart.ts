// A cart contains unique digital products. Recurring Club authorizations never
// enter this payment payload; they continue through the existing Club checkout.
export const CART_TYPES = ["course", "ebook", "combo", "package"] as const;
export type CartType = (typeof CART_TYPES)[number];
export type CartSelection = { type: CartType; slug: string };
export type CartLine = CartSelection & {
  id: string;
  name: string;
  amount_cents: number;
  cover_image_url?: string | null;
  tom_numerator: number;
  tom_denominator: number;
  rand: boolean;
};
export function parseCart(input: unknown): CartSelection[] {
  if (!Array.isArray(input) || !input.length || input.length > 20)
    throw Error("Escolha de 1 a 20 produtos.");
  const seen = new Set<string>();
  return input
    .map((item) => {
      if (
        !item ||
        !CART_TYPES.includes(item.type) ||
        typeof item.slug !== "string" ||
        !/^[a-z0-9][a-z0-9-]{0,119}$/.test(item.slug)
      )
        throw Error("Produto inválido no carrinho.");
      const key = `${item.type}:${item.slug}`;
      if (seen.has(key)) throw Error("Produto repetido no carrinho.");
      seen.add(key);
      return { type: item.type, slug: item.slug };
    })
    .sort((a, b) => `${a.type}:${a.slug}`.localeCompare(`${b.type}:${b.slug}`));
}
export function cartTotal(lines: CartLine[]): number {
  if (
    !lines.length ||
    lines.some(
      (l) => !Number.isSafeInteger(l.amount_cents) || l.amount_cents <= 0,
    )
  )
    throw Error("Preço indisponível.");
  const total = lines.reduce((n, l) => n + l.amount_cents, 0);
  if (!Number.isSafeInteger(total) || total > 10000000)
    throw Error("Valor do carrinho acima do limite.");
  return total;
}
export function cartPartnerAllocation(
  lines: CartLine[],
  partner: "tom" | "rand",
) {
  const total = cartTotal(lines);
  const share = lines.reduce(
    (n, l) =>
      n +
      l.amount_cents *
        (partner === "rand"
          ? Number(l.rand)
          : l.tom_numerator / l.tom_denominator),
    0,
  );
  if (!Number.isFinite(share) || share < 0 || share > total)
    throw Error("Rateio inválido no carrinho.");
  return {
    label: lines.map((l) => l.name).join(" + "),
    numerator: Math.round(share * 1000000),
    denominator: total * 1000000,
    components: lines.map((l) => ({
      type: l.type,
      id: l.id,
      name: l.name,
      weight_cents: l.amount_cents,
      tom: l.tom_numerator > 0,
    })),
  };
}
export function verifyCartPayment(
  order: { id: string; total_cents: number },
  payment: Record<string, any>,
) {
  if (
    payment.external_reference !== `cart:${order.id}` ||
    payment.metadata?.app !== "drinkeros" ||
    payment.metadata?.cart_order_id !== order.id ||
    payment.currency_id !== "BRL" ||
    Math.round(Number(payment.transaction_amount) * 100) !== order.total_cents
  )
    throw Error("Pagamento divergente do pedido.");
}

/** Never offer another payment while an earlier attempt may still approve. */
export function cartRecovery(
  expiresAt: string,
  statuses: string[],
  now = Date.now(),
) {
  const safe = statuses.every((s) => ["rejected", "cancelled"].includes(s));
  const expired = Date.parse(expiresAt) <= now;
  return { can_resume: safe && !expired, can_restart: safe && expired };
}
