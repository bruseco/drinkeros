// Server-only invitation. Creating it does not start the five-minute window.
export const RAND_EMAIL_OFFER_KEY = 'rand-business-email';
export const RAND_EMAIL_OFFER_SECONDS = 300;
export const RAND_EMAIL_OFFER_PATH = '/rand/oferta-business';

export async function ensureRandEmailOffer(db: any, paymentId: string) {
  const { data: purchase, error } = await db.from('purchases')
    .select('product_id,product_type,user_id,buyer_email,buyer_name,status')
    .eq('gateway', 'mercado_pago').eq('transaction_id', paymentId).maybeSingle();
  if (error || !purchase || purchase.status !== 'approved' || purchase.product_type !== 'combo' || !purchase.buyer_email) return null;
  const { data: combo } = await db.from('combos').select('slug').eq('id', purchase.product_id).maybeSingle();
  if (combo?.slug !== 'rand') return null;
  const { error: insertError } = await db.from('post_purchase_offers').upsert({
    offer_key: RAND_EMAIL_OFFER_KEY, source_payment_id: paymentId,
    source_user_id: purchase.user_id, buyer_email: purchase.buyer_email,
    buyer_name: purchase.buyer_name,
    // No pre-access countdown. Actual expiry is fixed atomically on first visit.
    expires_at: '9999-12-31T23:59:59Z',
  }, { onConflict: 'offer_key,source_payment_id', ignoreDuplicates: true });
  if (insertError) throw new Error('Não foi possível preparar a oferta exclusiva');
  const { data: offer, error: readError } = await db.from('post_purchase_offers')
    .select('id,status,offer_deadline_at').eq('offer_key', RAND_EMAIL_OFFER_KEY)
    .eq('source_payment_id', paymentId).maybeSingle();
  if (readError) throw new Error('Não foi possível consultar a oferta exclusiva');
  return offer;
}

export async function startRandEmailOffer(db: any, offer: any, nowMs: number) {
  if (offer.revealed_at || offer.offer_deadline_at || !['offered', 'accepted'].includes(offer.status)) return offer;
  const now = new Date(nowMs).toISOString();
  const deadline = new Date(nowMs + RAND_EMAIL_OFFER_SECONDS * 1000).toISOString();
  const { error } = await db.from('post_purchase_offers').update({
    revealed_at: now, viewed_at: now, offer_deadline_at: deadline, expires_at: deadline, updated_at: now,
  }).eq('id', offer.id).eq('offer_key', RAND_EMAIL_OFFER_KEY)
    .is('revealed_at', null).is('offer_deadline_at', null).eq('status', 'offered');
  if (error) throw new Error('Não foi possível iniciar a oferta');
  const { data: fresh, error: readError } = await db.from('post_purchase_offers')
    .select('*').eq('id', offer.id).eq('offer_key', RAND_EMAIL_OFFER_KEY).single();
  if (readError || !fresh) throw new Error('Não foi possível conferir o prazo');
  return fresh;
}
