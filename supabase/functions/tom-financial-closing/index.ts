import { cartPartnerAllocation, verifyCartPayment } from '../_shared/cart.ts';
import { serve } from 'https://deno.land/std@0.190.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { brMonth, calculateTomClosing, normalizeMpPayment, type TomPayment, type TomAllocation, allocateTomPayment } from '../_shared/tomClosing.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data: auth, error: authError } = await db.auth.getUser(token);
  if (authError || !auth.user) return json({ error: 'Sessão inválida.' }, 401);
  const { data: allowed, error: roleError } = await db.rpc('has_role', {
    _user_id: auth.user.id, _role: 'super_admin',
  });
  if (roleError || allowed !== true) return json({ error: 'Acesso negado.' }, 403);

  try {
    const { month } = await req.json();
    if (typeof month !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(month) || month<'2026-01' || month>brMonth(new Date().toISOString())) {
      return json({ error: 'Escolha um mês válido.' }, 400);
    }
    const { data: existing, error: existingError } = await db.from('tom_financial_closings')
      .select('*').eq('month', `${month}-01`).maybeSingle();
    if (existingError) throw existingError;
    if (existing && existing.status !== 'draft') return json({ closing: existing });
    // A failed refresh must invalidate the previous draft on the server too,
    // including after a reload or when another administrator has it open.
    const { error: invalidateError } = await db.from('tom_financial_closings')
      .update({ synced_at: '1970-01-01T00:00:00Z' }).eq('month', `${month}-01`).eq('status', 'draft');
    if (invalidateError) throw invalidateError;
    const mpToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN');
    if (!mpToken) throw new Error('Integração do Mercado Pago indisponível.');
    const { data: state, error: stateError } = await db.from('tom_closing_state').select('revision').eq('id', true).single();
    if (stateError) throw stateError;

    // Pagination is required: neither sale totals nor recognized refunds may be
    // silently truncated by PostgREST's default 1000-row limit.
    async function allRows(table: string, select: string, filter?: (q: any) => any) {
      const rows: any[] = [];
      for (let offset = 0; ; offset += 500) {
        let query = db.from(table).select(select).order(table === 'purchases' ? 'id' : table.endsWith('recognized_payments') ? 'payment_id' : table.endsWith('financial_closings') ? 'month' : 'id');
        if (filter) query = filter(query);
        const { data, error } = await query.range(offset, offset + 499);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 500) return rows;
      }
    }
    const courses = await allRows('courses','id,name,slug,price');
    const target = new Set(courses.filter(c=>['mixologia-avancada','drinkdelivery-engarrafados'].includes(c.slug)).map(c=>c.id));
    if(target.size!==2)throw Error('Cursos do Tom não encontrados.');
    const comboCourses = await allRows('combo_courses','id,combo_id,course_id');
    const comboEbooks = await allRows('combo_ebooks','id,combo_id,ebook_id');
    const ebooks = await allRows('ebooks','id,name,price');
    const combos = await allRows('combos','id,name');
    const targetCombos = new Set(comboCourses.filter(c=>target.has(c.course_id)).map(c=>c.combo_id));
    const allocations = new Map<string,TomAllocation>();
    for(const c of courses.filter(c=>target.has(c.id)))allocations.set('course:'+c.id,{label:c.name,numerator:1,denominator:1,components:[]});
    for(const combo of combos.filter(c=>targetCombos.has(c.id))){
      const components = [
        ...comboCourses.filter(c=>c.combo_id===combo.id).map(link=>{const c=courses.find(c=>c.id===link.course_id);return {type:'course',id:link.course_id,name:c?.name,price:c?.price,tom:target.has(link.course_id)}}),
        ...comboEbooks.filter(c=>c.combo_id===combo.id).map(link=>{const e=ebooks.find(e=>e.id===link.ebook_id);return {type:'ebook',id:link.ebook_id,name:e?.name,price:e?.price,tom:false}}),
      ];
      if(!components.length||components.some(c=>!c.name||c.price==null||!Number.isFinite(Number(c.price))||Number(c.price)<=0)) {
        // Fail only when this combo actually has a payment; never invent a missing weight.
        continue;
      }
      const unique=[...new Map(components.map(c=>[c.type+':'+c.id,c])).values()];
      const weights=unique.map(c=>({type:c.type,id:c.id,name:c.name,weight_cents:Math.round(Number(c.price)*100),tom:c.tom}));
      allocations.set('combo:'+combo.id,{label:combo.name,numerator:weights.filter(c=>c.tom).reduce((n,c)=>n+c.weight_cents,0),denominator:weights.reduce((n,c)=>n+c.weight_cents,0),components:weights});
    }
    const balances = await allRows('tom_recognized_payments', '*');
    const statements = await allRows('tom_financial_closings','month,report',q=>q); // custom ordering below
    const snapshots=new Map<string,TomAllocation>();
    for(const c of statements)for(const line of c.report.lines??[])if(line.allocation&&!snapshots.has(line.payment_id))snapshots.set(line.payment_id,line.allocation);
    for(const b of balances)if(b.allocation)snapshots.set(b.payment_id,b.allocation);
    // Independent monthly statements; unpaid months remain separate in the history.
    const carryMonths:string[]=[];
    const cartOrders=await allRows('cart_orders','id,payment_id,items,total_cents');
    const cartKeys=new Map<string,string>();
    for(const order of cartOrders){
      const allocation=cartPartnerAllocation(order.items,'tom');
      if(allocation.numerator>0){const key='cart:'+order.id;allocations.set(key,allocation);cartKeys.set(order.id,key);}
    }
    const purchases = await allRows('purchases', 'id,transaction_id,product_type,product_id', q => q.eq('gateway','mercado_pago').in('product_type',['course','combo']));
    const relevant=purchases.filter(p=>p.product_type==='course'?target.has(p.product_id):targetCombos.has(p.product_id));
    const products = new Map<string,string>();
    for(const p of relevant){const key=p.product_type+':'+p.product_id;const old=products.get(String(p.transaction_id));if(old&&old!==key)throw Error('Um pagamento está vinculado a produtos diferentes.');products.set(String(p.transaction_id),key);}
    for(const order of cartOrders)if(order.payment_id&&cartKeys.has(order.id))products.set(String(order.payment_id),cartKeys.get(order.id)!);
    const known = new Set<string>(products.keys());
    const ids = new Set<string>([...known,...balances.map(b=>String(b.payment_id))]);
    const raw = new Map<string, Record<string, any>>();
    const mpFetch = async (path: string) => {
      const response = await fetch(`https://api.mercadopago.com${path}`, {
        headers: { Authorization: `Bearer ${mpToken}` }, signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Não foi possível consultar todos os pagamentos e taxas no Mercado Pago. Tente atualizar novamente.');
      return response.json();
    };
    const productKey=(p:Record<string,any>):string|null=>{
      if(p.metadata?.app==='drinkeros'&&String(p.external_reference??'').startsWith('cart:')){const order=cartOrders.find(o=>o.id===String(p.external_reference).slice(5));if(!order)return null;verifyCartPayment(order,p);return cartKeys.get(order.id)??null;}
      const type=p.metadata?.product_type,id=p.metadata?.product_id;
      if(type==='course'&&target.has(id)||type==='combo'&&targetCombos.has(id))return type+':'+id;
      const ref=String(p.external_reference??'').split(':');
      if(ref[0]==='course'&&target.has(ref[1])||ref[0]==='combo'&&targetCombos.has(ref[1]))return ref[0]+':'+ref[1];
      return null;
    };
    const matchesTom = (p:Record<string,any>)=>productKey(p)!==null;
    // Search the gateway as well as the local canonical purchase history, so a
    // delayed webhook does not omit a Tom sale from the month's statement.
    const [year, number] = month.split('-').map(Number);
    const endYear = number === 12 ? year + 1 : year;
    const endMonth = number === 12 ? '01' : String(number + 1).padStart(2, '0');
    for (let offset = 0; ; offset += 100) {
      const params = new URLSearchParams({
        range: 'date_approved', begin_date: '2026-01-01T00:00:00.000-03:00',
        end_date: `${endYear}-${endMonth}-01T00:00:00.000-03:00`,
        sort: 'id', criteria: 'asc', limit: '100', offset: String(offset),
      });
      const page = await mpFetch(`/v1/payments/search?${params}`);
      if (!Array.isArray(page.results) || !Number.isFinite(Number(page.paging?.total))) {
        throw new Error('Resposta incompleta do Mercado Pago.');
      }
      for (const p of page.results) {
        if (matchesTom(p) || known.has(String(p.id))) {ids.add(String(p.id));const key=productKey(p);if(key&&!products.has(String(p.id)))products.set(String(p.id),key);}
      }
      if (offset + page.results.length >= Number(page.paging.total)) break;
      if (!page.results.length || offset >= 9900) throw new Error('Consulta incompleta: não foi possível conciliar todos os pagamentos.');
    }
    const queue = [...ids];
    let next = 0;
    // Four API requests in flight; this is ordinary I/O, not agent delegation.
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
      while (next < queue.length) {
        const id = queue[next++];
        if (!/^\d+$/.test(id)) throw new Error('Referência de pagamento inválida no histórico Tom.');
        const payment = await mpFetch(`/v1/payments/${id}`);
        if (String(payment.id) !== id) throw new Error('Referência divergente no Mercado Pago.');
        if (!matchesTom(payment) && !known.has(id) && !snapshots.has(id)) throw new Error('Não foi possível confirmar o produto de um pagamento já acertado.');
        const key=productKey(payment);
        if(key && products.has(id) && key!==products.get(id))throw Error('Produto divergente entre histórico e Mercado Pago.');
        raw.set(id, payment);
      }
    }));
    const payments: TomPayment[] = [];
    const recognized = new Set(balances.filter(b => b.month <= month).map(b => b.payment_id));
    for (const p of raw.values()) {
      if (!recognized.has(String(p.id)) && (!p.date_approved ||
        (brMonth(String(p.date_approved)) !== month && !carryMonths.includes(brMonth(String(p.date_approved)))))) continue;
      const normalized = normalizeMpPayment(p);
      if (normalized) {
        if(brMonth(normalized.paid_at)<'2026-01')continue;
        const key=products.get(String(p.id))||productKey(p);
        const allocation=snapshots.get(String(p.id))||(key?allocations.get(key):null);
        if(!allocation)throw Error('Rateio indisponível: confira os preços de todos os produtos do combo.');
        payments.push(allocateTomPayment(normalized,allocation));
      }
    }
    for (const b of balances.filter(b => b.month <= month)) {
      if (!payments.some(p => p.payment_id === b.payment_id)) {
        throw new Error('Não foi possível reconciliar um pagamento de fechamento anterior.');
      }
    }
    const report = calculateTomClosing(month, payments, balances, carryMonths);
    const { data: closing, error: saveError } = await db.rpc('prepare_tom_closing', {
      p_month: `${month}-01`, p_report: report, p_revision: state.revision,
    });
    if (saveError) throw saveError;
    return json({ closing });
  } catch (error) {
    // No buyer data, raw provider payload, or credentials in responses/logs.
    console.error('[tom-closing] sync failed');
    return json({ error: error instanceof Error ? error.message : 'Não foi possível preparar o fechamento. Atualize novamente.' }, 400);
  }
});
