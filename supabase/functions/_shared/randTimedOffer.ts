const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export class RandTimedPriceChanged extends Error {
  constructor(public amount: number) { super('O prazo da oferta terminou ou o preço mudou. Confira o valor antes de pagar.'); }
}
export async function randTimedQuote(admin: any, input: { visitor?: unknown; token?: unknown; activate?: boolean }) {
  const value = input.token ?? input.visitor;
  if (typeof value !== 'string' || !UUID.test(value)) throw Error('Oferta RAND inválida. Volte à página do curso.');
  const { data, error } = await admin.rpc('rand_timed_offer_quote', {
    _visitor: input.token ? null : input.visitor,
    _token: input.token ?? null,
    _activate: input.activate === true,
  });
  if (error || !data?.[0]) throw Error('Não foi possível validar a oferta RAND. Tente novamente.');
  return data[0];
}
export async function randTimedPaymentPrice(admin: any, body: any, type: string, slug: string, normalPrice: number) {
  if (!body.rand_offer_token) {
    if (type === 'combo' && slug === 'rand' && body.rand_variant === 'b' && body.rand_experiment === 'rand-offer-v2') throw Error('Valide a oferta RAND antes de pagar.');
    return null;
  }
  if (type !== 'combo' || slug !== 'rand') throw Error('Oferta válida somente para o Pacote RAND.');
  const q = await randTimedQuote(admin, { token: body.rand_offer_token });
  if (body.rand_variant !== 'b' || String(body.rand_visitor).toLowerCase() !== q.visitor_id) throw Error('A oferta não corresponde a este checkout.');
  const price = q.expired ? Number(q.full_price) : Math.min(Number(q.price), normalPrice);
  if (Math.round(Number(body.expected_amount) * 100) !== Math.round(price * 100)) throw new RandTimedPriceChanged(price);
  return price;
}
