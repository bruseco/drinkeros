// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ensureRandEmailOffer, startRandEmailOffer, RAND_EMAIL_OFFER_KEY } from '../../supabase/functions/_shared/randEmailOffer';

function fixture({ slug = 'rand', status = 'approved', productType = 'combo', fail = false } = {}) {
  const offers = new Map<string, any>();
  const purchase = { product_id: 'rand-id', product_type: productType, status, user_id: 'buyer', buyer_email: 'buyer@example.com', buyer_name: 'Buyer' };
  const db = { from(table: string) {
    let op = 'read'; let value: any; const filters: [string, any][] = []; let ignore = false;
    const result = () => {
      if (fail) return { error: { message: 'unavailable' } };
      if (table === 'purchases') return { data: purchase };
      if (table === 'combos') return { data: { slug } };
      if (op === 'upsert') {
        const key = `${value.offer_key}:${value.source_payment_id}`;
        if (!ignore || !offers.has(key)) offers.set(key, { id: 'opaque-ref', status: 'offered', revealed_at: null, offer_deadline_at: null, ...value });
      }
      let rows = [...offers.values()].filter(row => filters.every(([key, val]) => row[key] === val));
      if (op === 'update') rows.forEach(row => Object.assign(row, value));
      return { data: rows[0] || null, error: null };
    };
    const q: any = { select: () => q, eq: (k: string, v: any) => { filters.push([k, v]); return q; },
      is: (k: string, v: any) => { filters.push([k, v]); return q; },
      update: (v: any) => { value = v; op = 'update'; return q; },
      upsert: (v: any, options: any) => { value = v; op = 'upsert'; ignore = options.ignoreDuplicates; return q; },
      maybeSingle: async () => result(), single: async () => result(), then: (resolve: any) => resolve(result()) };
    return q;
  }};
  return { db, offers };
}

describe('RAND email invitation', () => {
  it.each([{ slug: 'business' }, { status: 'refunded' }, { productType: 'course' }])('does not invite other products or refunded purchases: %j', async options => {
    const f = fixture(options); expect(await ensureRandEmailOffer(f.db, 'payment-1')).toBeNull(); expect(f.offers.size).toBe(0);
  });
  it('creates only one opaque invitation, without starting the deadline or resetting an existing one', async () => {
    const f = fixture();
    const first = await ensureRandEmailOffer(f.db, 'payment-1');
    expect(first).toMatchObject({ offer_key: RAND_EMAIL_OFFER_KEY, offer_deadline_at: null });
    await startRandEmailOffer(f.db, first, 1_800_000_000_000);
    const deadline = first.offer_deadline_at;
    await ensureRandEmailOffer(f.db, 'payment-1');
    expect(f.offers.size).toBe(1); expect(first.offer_deadline_at).toBe(deadline);
  });
  it('starts exactly five minutes on first access, with one shared deadline across simultaneous visits', async () => {
    const f = fixture(); const original = await ensureRandEmailOffer(f.db, 'payment-1');
    const initial = { ...original }; const later = { ...original };
    const now = 1_800_000_000_000;
    const [a, b] = await Promise.all([startRandEmailOffer(f.db, initial, now), startRandEmailOffer(f.db, later, now + 50_000)]);
    expect(a.offer_deadline_at).toBe(new Date(now + 300_000).toISOString());
    expect(b.offer_deadline_at).toBe(a.offer_deadline_at);
    expect(a.expires_at).toBe(a.offer_deadline_at);
    const reopened = await startRandEmailOffer(f.db, { ...a }, now + 600_000);
    expect(reopened.offer_deadline_at).toBe(a.offer_deadline_at);
  });
  it.each(['declined', 'paid'])('does not reopen an offer that is %s', async status => {
    const f = fixture(); const offer = await ensureRandEmailOffer(f.db, 'payment-1'); offer.status = status;
    const after = await startRandEmailOffer(f.db, { ...offer }, Date.now());
    expect(after.offer_deadline_at).toBeNull();
  });
  it('fails closed if the deadline cannot be stored', async () => {
    const f = fixture({ fail: true });
    await expect(startRandEmailOffer(f.db, { id: 'x', status: 'offered' }, Date.now())).rejects.toThrow();
  });
});
