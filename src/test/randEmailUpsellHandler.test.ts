// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { expect, it, vi } from 'vitest';
import { RAND_EMAIL_OFFER_KEY } from '../../supabase/functions/_shared/randEmailOffer';

const reference = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
function fixture(options: { email?: boolean; expired?: boolean; refunded?: boolean; owned?: boolean; authenticated?: boolean } = {}) {
  const now = Date.now();
  const offer = { id: reference, offer_key: options.email === false ? 'rand-pacote-business' : RAND_EMAIL_OFFER_KEY,
    source_payment_id: '123456789', source_user_id: 'buyer-1', buyer_email: 'buyer@example.com',
    status: 'offered', watched_seconds: 0, checkout_attempts: 0,
    revealed_at: options.expired ? new Date(now - 360_000).toISOString() : null,
    offer_deadline_at: options.expired ? new Date(now - 60_000).toISOString() : null,
    expires_at: new Date(now + 3600_000).toISOString() };
  const db = { auth: { getUser: vi.fn().mockResolvedValue(options.authenticated ? { data: { user: { id: 'buyer-1' } } } : { data: {}, error: {} }) },
    from(table: string) {
      let filters: [string, any][] = []; let op = 'read';
      const result = () => {
        if (table === 'combos') return { data: { id: 'business', slug: 'pacote-business', name: 'Business', price: 797 } };
        if (table === 'combo_courses') return { data: [{ course_id: 'course-1' }] };
        if (table === 'user_courses') return { data: options.owned ? [{ course_id: 'course-1', expires_at: null }] : [] };
        if (table === 'post_purchase_offers') return { data: op === 'read' ? { ...offer } : [] };
        if (table === 'purchases') {
          expect(filters).toContainEqual(['user_id', 'buyer-1']);
          expect(filters).toContainEqual(['status', 'approved']);
          return { data: [{ transaction_id: '123456789' }] };
        }
        return { data: null };
      };
      const q: any = { select: () => q, eq: (k: string, v: any) => { filters.push([k, v]); return q; },
        in: () => q, is: () => q, neq: () => q, gt: () => q, order: () => q, limit: () => q,
        update: () => { op = 'update'; return q; }, maybeSingle: async () => result(), single: async () => result(), then: (resolve: any) => resolve(result()) };
      return q;
    }, rpc: vi.fn().mockResolvedValue({}) };
  const start = vi.fn(async (_db: any, row: any, started: number) => ({ ...row, revealed_at: new Date(started).toISOString(), offer_deadline_at: new Date(started + 300_000).toISOString() }));
  const ensure = vi.fn().mockResolvedValue({ id: reference, status: 'offered', offer_deadline_at: null });
  const gateway = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') throw new Error('Tests must not create payments');
    return new Response(JSON.stringify({ status: options.refunded ? 'refunded' : 'approved', metadata: { product_slug: 'rand' } }));
  });
  let handler: (req: Request) => Promise<Response>;
  const source = readFileSync('supabase/functions/rand-upsell/index.ts', 'utf8').replace(/^import[\s\S]*?from ["'][^"']+["'];\s*/gm, '').replace('export const ONE_CLICK_ENABLED', 'const ONE_CLICK_ENABLED');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  runInNewContext(js, { serve: (fn: typeof handler) => { handler = fn; }, Deno: { env: { get: () => 'test-only' } }, createClient: () => db,
    startRandEmailOffer: start, ensureRandEmailOffer: ensure, RAND_EMAIL_OFFER_KEY, saveMetaTrackingContext: vi.fn(),
    Date, fetch: gateway, Response, console: { log: vi.fn(), warn: vi.fn(), error: vi.fn() } });
  return { start, ensure, gateway, async request(action: string) {
    const response = await handler(new Request('https://example.com/function', { method: 'POST', headers: { authorization: 'Bearer test' }, body: JSON.stringify({ action, ref: reference, formData: { payment_method_id: 'pix' } }) }));
    return { status: response.status, body: await response.json() };
  }};
}
it('requires authentication before revealing any invitation', async () => {
  const f = fixture(); expect((await f.request('invitation')).status).toBe(401); expect(f.ensure).not.toHaveBeenCalled();
});
it('looks up only approved purchases belonging to the logged-in user; banner does not start clock', async () => {
  const f = fixture({ authenticated: true }); const r = await f.request('invitation');
  expect(r.body).toMatchObject({ eligible: true, ref: reference, discount_percent: 87 });
  expect(f.start).not.toHaveBeenCalled(); expect(f.gateway).not.toHaveBeenCalled();
});
it('starts the email clock after checking the original approved RAND purchase', async () => {
  const f = fixture(); const r = await f.request('get');
  expect(r.status).toBe(200); expect(f.start).toHaveBeenCalledTimes(1); expect(r.body.price).toBe(97);
  expect(Date.parse(r.body.offer_deadline_at) - Date.parse(r.body.revealed_at)).toBe(300_000);
});
it('does not start an email clock for refunded RAND or an existing Business owner', async () => {
  for (const options of [{ refunded: true }, { owned: true }]) {
    const f = fixture(options); expect((await f.request('get')).status).toBe(409); expect(f.start).not.toHaveBeenCalled();
  }
});
it('keeps the existing video gate and never calls email activation for it', async () => {
  const f = fixture({ email: false }); expect((await f.request('get')).status).toBe(200);
  expect((await f.request('reveal')).body.code).toBe('not_ready'); expect(f.start).not.toHaveBeenCalled();
});
it('rejects expired email discounts at the server without a gateway payment request', async () => {
  const f = fixture({ expired: true }); const r = await f.request('pay');
  expect(r.status).toBe(409); expect(r.body.code).toBe('expired');
  expect(f.gateway.mock.calls.every(([, options]) => options?.method !== 'POST')).toBe(true);
});
