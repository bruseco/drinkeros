import { expect, it } from 'vitest';
import { cartPreferencePayload, cartPreferenceFailure } from '../../supabase/functions/_shared/cartPreference';
const order = { id: 'existing-order', created_at: '2026-12-23 11:02:05.759425+00', expires_at: '2026-12-23 11:32:05.759425+00' };
const items = [{ type: 'ebook' as const, id: 'ebook-id', slug: 'ebook', name: 'E-book', amount_cents: 3760, tom_numerator: 0, tom_denominator: 1, rand: false }, { type: 'course' as const, id: 'course-id', slug: 'course', name: 'Curso', amount_cents: 39760, tom_numerator: 0, tom_denominator: 1, rand: false }];
const make = () => cartPreferencePayload({ order, items, email: 'buyer@example.test', notificationUrl: 'https://example.test/webhook' });
it('sends exact server-priced multi-item totals with the supported Checkout Pro methods', () => {
  const p = make();
  expect(p.items.map(i => i.unit_price)).toEqual([37.60, 397.60]);
  expect(p.items.reduce((n, i) => n + Math.round(i.unit_price * 100), 0)).toBe(43520);
  expect(p.payment_methods.installments).toBe(12);
  expect(p.payment_methods.excluded_payment_types.map(t => t.id)).toEqual(['ticket', 'atm']);
  expect(JSON.stringify(p)).not.toContain('account_money');
  expect(p.external_reference).toBe('cart:existing-order');
  expect(p.metadata).toEqual({app: 'drinkeros', product_type: 'cart', cart_order_id: 'existing-order'});
});
it('normalizes both PostgreSQL validity endpoints to the documented ISO format without extending the order', () => {
  const p = make();
  expect(p.expiration_date_from).toBe('2026-12-23T11:02:05.759+00:00');
  expect(p.expiration_date_to).toBe('2026-12-23T11:32:05.759+00:00');
  expect(Date.parse(p.expiration_date_to) - Date.parse(p.expiration_date_from)).toBe(30 * 60000);
  for (const bad of [{...order, created_at: 'invalid'}, {...order, expires_at: order.created_at}])
    expect(() => cartPreferencePayload({order: bad, items, notificationUrl: 'https://example.test/webhook'})).toThrow();
});
it('uses the same order on every return route and preserves the webhook destination', () => {
  const p = make();
  expect(new Set(Object.values(p.back_urls))).toEqual(new Set(['https://drinkeros.com/carrinho?pedido=existing-order']));
  expect(p.notification_url).toBe('https://example.test/webhook');
});
it('reports rejection codes without logging credentials, payer data, URLs or raw gateway messages', () => {
  const info = cartPreferenceFailure(400, {error: 'invalid_payment_methods', message: 'buyer@example.test secret', access_token: 'secret', cause:[{code:'invalid_payment_type', message:'secret'}], payer:{email:'buyer@example.test'}});
  expect(info).toEqual({status:400,error_code:'invalid_payment_methods',cause_codes:['invalid_payment_type'],has_preference_id:false,has_init_point:false});
  expect(JSON.stringify(info)).not.toMatch(/secret|buyer@/);
});
