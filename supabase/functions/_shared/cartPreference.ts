import type { CartLine } from './cart.ts';

// Checkout Pro does not permit excluding account_money. Expiry must include
// both endpoints in the gateway's ISO-8601 format (not raw PostgreSQL dates).
export function cartPreferencePayload(input: {
  order: { id: string; created_at: string; expires_at: string };
  items: CartLine[];
  email?: string;
  notificationUrl: string;
}) {
  const { order } = input;
  const from = new Date(order.created_at), to = new Date(order.expires_at);
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || to <= from)
    throw Error('Este pedido possui um prazo inválido.');
  const base = `https://drinkeros.com/carrinho?pedido=${order.id}`;
  const iso = (date: Date) => date.toISOString().replace('Z', '+00:00');
  return {
    items: input.items.map(l => ({ id: l.id, title: l.name, quantity: 1, currency_id: 'BRL', unit_price: l.amount_cents / 100 })),
    payer: { email: input.email },
    external_reference: `cart:${order.id}`,
    metadata: { app: 'drinkeros', product_type: 'cart', cart_order_id: order.id },
    notification_url: input.notificationUrl,
    back_urls: { success: base, pending: base, failure: base },
    auto_return: 'approved',
    payment_methods: { installments: 12, excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] },
    statement_descriptor: 'DRINKEROS',
    expires: true,
    expiration_date_from: iso(from),
    expiration_date_to: iso(to),
  };
}

// Keep credentials, buyer data and the gateway's raw response out of logs.
export function cartPreferenceFailure(status: number, response: any) {
  const code = (v: unknown) => typeof v === 'string' || typeof v === 'number'
    ? String(v).replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80) : undefined;
  return { status, error_code: code(response?.error),
    cause_codes: Array.isArray(response?.cause) ? response.cause.map((c: any) => code(c?.code)).filter(Boolean).slice(0, 5) : [],
    has_preference_id: !!response?.id, has_init_point: !!response?.init_point };
}
