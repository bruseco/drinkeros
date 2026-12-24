// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const args = { gateway: 'mercado_pago', transactionId: '123456789', userId: 'buyer-1', email: 'buyer@example.com',
  wasCreated: false, productName: 'RAND', productType: 'combo', amountPaid: 197, currency: 'BRL', siteUrl: 'https://drinkeros.com' };
function sender({ failing = false } = {}) {
  let locked = false;
  const db = { from: () => { const q: any = { update: () => q, eq: () => q, is: () => q,
    select: async () => { const data = locked ? [] : [{ id: 'purchase' }]; locked = true; return { data }; } }; return q; } };
  const sent = vi.fn().mockResolvedValue({ success: true });
  const ensure = failing ? vi.fn().mockRejectedValue(new Error('unavailable')) : vi.fn().mockResolvedValue({ id: 'private-ref', status: 'offered', offer_deadline_at: null });
  const source = readFileSync('supabase/functions/_shared/sendPurchaseEmails.ts', 'utf8')
    .replace(/^import .*?;\s*/gm, '').replace(/^export /gm, '');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const api = runInNewContext(`${js}\n({sendPurchaseEmails});`, { sendTemplateEmailWithLog: sent, ensureRandEmailOffer: ensure,
    RAND_EMAIL_OFFER_PATH: '/rand/oferta-business', Date, Intl, encodeURIComponent,
    console: { log: vi.fn(), warn: vi.fn() } });
  return { sent, ensure, send: (extra = {}) => api.sendPurchaseEmails(db, { ...args, ...extra }) };
}
it('adds the exclusive reference to the single existing confirmation, without another send on webhook replay', async () => {
  const f = sender(); await f.send(); await f.send();
  expect(f.sent).toHaveBeenCalledTimes(1); expect(f.ensure).toHaveBeenCalledTimes(1);
  expect(f.sent.mock.calls[0][1]).toMatchObject({ templateName: 'purchase-confirmed', idempotencyKey: 'purchase-confirmed:mercado_pago:123456789',
    templateData: { randBusinessOfferUrl: 'https://drinkeros.com/rand/oferta-business?ref=private-ref' } });
});
it('does not delay or lose the purchase confirmation if invitation preparation fails', async () => {
  const f = sender({ failing: true }); await f.send();
  expect(f.sent).toHaveBeenCalledTimes(1); expect(f.sent.mock.calls[0][1].templateData.randBusinessOfferUrl).toBeUndefined();
});
it.each([{ gateway: 'stripe' }, { productType: 'course' }])('keeps unrelated purchases unchanged: %j', async extra => {
  const f = sender(); await f.send(extra); expect(f.ensure).not.toHaveBeenCalled();
  expect(f.sent).toHaveBeenCalledTimes(1); expect(f.sent.mock.calls[0][1].templateData.randBusinessOfferUrl).toBeUndefined();
});
it('renders the upsell only when a server-provided invitation is present', () => {
  const source = readFileSync('supabase/functions/_shared/transactional-email-templates/purchase-confirmed.tsx', 'utf8')
    .replace(/^import[\s\S]*?from ["'][^"']+["']\s*/gm, '').replace(/^export /gm, '');
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText;
  const component = (tag: string) => ({ children, ...props }: any) => React.createElement(tag, props, children);
  const components: any = Object.fromEntries(['Html', 'Head', 'Body', 'Container', 'Heading', 'Preview', 'Section', 'Text', 'Hr', 'Button'].map(name => [name, component(name === 'Button' ? 'a' : 'div')]));
  const template = runInNewContext(`${js}\n(template);`, { React, ...components });
  const ordinary = renderToStaticMarkup(React.createElement(template.component, { productName: 'Outro produto' }));
  expect(ordinary).not.toContain('Ver minha oferta exclusiva');
  const rand = renderToStaticMarkup(React.createElement(template.component, { productName: 'RAND', randBusinessOfferUrl: 'https://drinkeros.com/rand/oferta-business?ref=private-ref' }));
  expect(rand).toContain('Ver minha oferta exclusiva'); expect(rand).toContain('R$97'); expect(rand).toContain('ref=private-ref');
});
