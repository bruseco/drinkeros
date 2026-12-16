import {afterEach,expect,it,vi} from 'vitest';
import {handleGuestCheckout} from '../../supabase/functions/club-guest-checkout/handler';
import {approvedInvoice,guestCanActivate} from '../../supabase/functions/_shared/clubGuest';
const token='a'.repeat(64);
const baseRow={id:'00000000-0000-0000-0000-000000000001',token_hash:token,email:'buyer@example.com',method:'card',amount:97,status:'pending',mp_id:'pre-1',created_at:new Date().toISOString(),last_checked_at:null,activation_claimed_at:null};
function setup({catalog=false,campaign=false,row=baseRow as any,purchase=null as any,user=null as any,claimed=true,offer={user_id:null,expires_at:new Date(Date.now()+900000).toISOString()},invoices=[] as any[]}={}){
 let current=row;let activations=0;const updates:any[]=[];
 const admin={from:vi.fn((table:string)=>{
  let operation='select',changes:any=null;
  const q:any={select:()=>q,eq:()=>q,is:()=>q,gte:()=>q,order:()=>q,limit:()=>q,update:(value:any)=>{operation='update';changes=value;return q},single:async()=>({data:{enabled:true,catalog20_enabled:catalog},error:null}),maybeSingle:async()=>({data:table==='club_guest_checkouts'?current:table==='clube_public_offers'?offer:purchase,error:null}),then:(resolve:any)=>{if(operation==='update'){updates.push(changes);current={...current,...changes};return Promise.resolve(resolve({data:[{id:current.id}],error:null}))}return Promise.resolve(resolve({data:[],error:null}))}};return q;
 }),rpc:vi.fn(async(name,args)=>{if(name==='public_black80_campaign')return {data:[{enabled:campaign}],error:null};if(!current)current={...baseRow,amount:name==='claim_club_monthly_checkout'?7:args?._amount||97,billing_months:name==='claim_club_monthly_checkout'?1:12};return{data:[{claimed}],error:null}}),auth:{admin:{getUserById:vi.fn(async()=>({data:{user},error:null})),updateUserById:vi.fn(async()=>{activations++;return{error:null}})}}};
 const gateway=vi.fn(async(input:any,init:any)=>{const url=String(input);if(url.includes('/preapproval/search'))return new Response(JSON.stringify({results:[]}),{status:200});if(url.includes('/authorized_payments/search'))return new Response(JSON.stringify({results:invoices}),{status:200});if(url.includes('/mercadopago-webhook'))return new Response('{}',{status:200});if(init?.method==='POST')return new Response(JSON.stringify({id:'pre-1',status:'authorized'}),{status:200});return new Response('{}',{status:200})});
 vi.stubGlobal('fetch',gateway);vi.stubGlobal('AbortSignal',{timeout:()=>undefined});
 const request=async(body:any)=>{const response=await handleGuestCheckout(new Request('https://test/checkout',{method:'POST',body:JSON.stringify({checkout_token:token,...body})}),{admin,mpToken:'fake',supabaseUrl:'https://local',serviceKey:'internal'});return{status:response.status,body:await response.json()}};
 return{request,gateway,admin,updates,get activations(){return activations}};
}
afterEach(()=>vi.unstubAllGlobals());
it('does not treat subscription authorization as an approved payment',async()=>{
 const s=setup();const result=await s.request({action:'status'});expect(result.body.status).toBe('pending');expect(s.activations).toBe(0);
 expect(approvedInvoice({status:'authorized'})).toBe(false);expect(approvedInvoice({status:'processed',payment:{status:'approved'}})).toBe(true);
});
it('replaying create never submits another charge',async()=>{
 const s=setup();await s.request({action:'create',method:'card',formData:{token:'card'}});
 expect(s.gateway.mock.calls.filter(([,init])=>init?.method==='POST'&&!String(init?.body).includes('club-guest-checkout')).length).toBe(0);
});
it('rejects a fabricated/expired price before creating any charge',async()=>{
 const s=setup({row:null});const result=await s.request({action:'create',method:'card',expected_amount:97,formData:{token:'card',payer:{email:'buyer@example.com'}}});
 expect(result.status).toBe(409);expect(result.body.amount).toBe(197);expect(s.admin.rpc.mock.calls.some(([name])=>name.startsWith('claim_'))).toBe(false);expect(s.gateway).not.toHaveBeenCalled();
});
it('does not allow low prices from an account-bound offer for a guest',async()=>{
 const s=setup({row:null,offer:{user_id:'existing',expires_at:new Date(Date.now()+900000).toISOString()}});const result=await s.request({action:'quote',public_offer_token:'b'.repeat(64)});expect(result.status).toBe(503);
});
it('blocks arbitrary tokens and unauthenticated claims without a matching paid purchase',async()=>{
 const s=setup();expect((await s.request({action:'activate',checkout_token:'invalid',password:'password123'})).status).toBe(400);
 expect((await s.request({action:'activate',password:'password123'})).body.status).toBe('pending');expect(s.activations).toBe(0);
});
it('never resets the password of an existing account',async()=>{
 const purchase={user_id:'existing',buyer_email:'buyer@example.com',status:'approved',product_type:'club',user_was_created:false};
 const s=setup({purchase,user:{id:'existing',email:'buyer@example.com',last_sign_in_at:null}});
 const result=await s.request({action:'activate',password:'password123'});expect(result.status).toBe(409);expect(s.activations).toBe(0);
});
it('permits a single activation only for a newly created matching paid account',async()=>{
 const purchase={user_id:'new',buyer_email:'buyer@example.com',status:'approved',product_type:'club',user_was_created:true};
 const user={id:'new',email:'buyer@example.com',last_sign_in_at:null};const s=setup({purchase,user});
 expect((await s.request({action:'activate',password:'password123'})).body.status).toBe('activated');
 expect((await s.request({action:'activate',password:'different'})).status).toBe(409);expect(s.activations).toBe(1);
 expect(guestCanActivate(purchase,{...user,last_sign_in_at:'today'},'buyer@example.com')).toBe(false);
 expect(guestCanActivate(purchase,user,'someone@example.com')).toBe(false);
});

it('creates one subscription using the server quote and only then waits for the actual charge',async()=>{
 const s=setup({row:null});const result=await s.request({action:'create',method:'card',public_offer_token:'b'.repeat(64),expected_amount:87,formData:{token:'fake-card',payer:{email:'buyer@example.com'}}});
 expect(result.body.status).toBe('pending');const charge=s.gateway.mock.calls.find(([url,init])=>String(url).endsWith('/preapproval')&&init?.method==='POST');expect(charge).toBeDefined();expect(JSON.parse(String(charge![1].body)).auto_recurring.transaction_amount).toBe(87);
 await s.request({action:'create',method:'card',expected_amount:87});expect(s.gateway.mock.calls.filter(([url,init])=>String(url).endsWith('/preapproval')&&init?.method==='POST')).toHaveLength(1);
 expect(s.updates.some(u=>'password' in u||'token' in u)).toBe(false);
});

it.each(['card','pix'])('uses the server R$87 quote for new %s payments',async(method)=>{
 const s=setup({row:null});
 const quote=await s.request({action:'quote',public_offer_token:'b'.repeat(64)});expect(quote.body.price).toBe(87);
 const stale=await s.request({action:'create',method,public_offer_token:'b'.repeat(64),expected_amount:97,formData:{token:'card',payer:{email:'buyer@example.com'}}});expect(stale.status).toBe(409);expect(stale.body.amount).toBe(87);expect(s.gateway).not.toHaveBeenCalled();
 await s.request({action:'create',method,public_offer_token:'b'.repeat(64),expected_amount:87,formData:{token:'card',payer:{email:'buyer@example.com'}}});
 const call=s.gateway.mock.calls.find(([url,init])=>init?.method==='POST'&&!String(url).includes('/mercadopago-webhook'));
 expect(call).toBeDefined();const payload=JSON.parse(call![1].body as string);expect(method==='card'?payload.auto_recurring.transaction_amount:payload.transaction_amount).toBe(87);
});

it('prices the monthly B subscription on the server and refuses Pix or tampered prices',async()=>{
 const s=setup({row:null});
 expect((await s.request({action:'quote',billing_plan:'monthly-b'})).body.price).toBe(7);
 expect((await s.request({action:'create',billing_plan:'monthly-b',method:'pix',expected_amount:7,formData:{payer:{email:'buyer@example.com'}}})).status).toBe(400);
 expect((await s.request({action:'create',billing_plan:'monthly-b',method:'card',expected_amount:1,formData:{token:'fake',payer:{email:'buyer@example.com'}}})).status).toBe(409);
 expect(s.gateway).not.toHaveBeenCalled();
});
it('creates exactly one R$7 monthly card subscription and never grants access from authorization alone',async()=>{
 const s=setup({row:null});
 const input={action:'create',billing_plan:'monthly-b',method:'card',expected_amount:7,frequency:12,amount:1,formData:{token:'fake',payer:{email:'buyer@example.com'}}};
 expect((await s.request(input)).body.status).toBe('pending');
 const create=s.gateway.mock.calls.filter(([url,init])=>String(url).endsWith('/preapproval')&&init?.method==='POST');
 expect(create).toHaveLength(1);
 const payload=JSON.parse(String(create[0][1].body));
 expect(payload.auto_recurring).toEqual({frequency:1,frequency_type:'months',transaction_amount:7,currency_id:'BRL'});
 expect(payload.external_reference).toContain(':clube');
 await s.request(input);
 expect(s.gateway.mock.calls.filter(([url,init])=>String(url).endsWith('/preapproval')&&init?.method==='POST')).toHaveLength(1);
 expect(s.activations).toBe(0);
});
it('does not reuse annual checkout tokens for monthly subscriptions',async()=>{
 const s=setup();expect((await s.request({action:'status',billing_plan:'monthly-b'})).status).toBe(409);expect(s.gateway).not.toHaveBeenCalled();
});


it('quotes and creates one annual R$47 subscription during BLACK80 while monthly stays R$7',async()=>{
 vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-27T12:00:00-03:00'));
 try {
  const s=setup({campaign:true,row:null});
  expect((await s.request({action:'quote'})).body.price).toBe(47);
  expect((await s.request({action:'quote',billing_plan:'monthly-b'})).body.price).toBe(7);
  const response=await s.request({action:'create',method:'card',expected_amount:47,formData:{token:'fake-card',payer:{email:'buyer@example.com'}}});
  expect(response.body.status).toBe('pending');
  const posts=()=>s.gateway.mock.calls.filter(([url,init])=>String(url).endsWith('/preapproval')&&init?.method==='POST');
  expect(posts()).toHaveLength(1);
  expect(JSON.parse(String(posts()[0][1].body)).auto_recurring).toMatchObject({transaction_amount:47,frequency:12});
  await s.request({action:'create',method:'card',expected_amount:47});
  expect(posts()).toHaveLength(1);expect(s.activations).toBe(0);
 }finally{vi.useRealTimers()}
});

it.each(['card','pix'])('charges the catalog annual price for %s while its manual flag is on',async method=>{
 const s=setup({row:null,catalog:true});
 expect((await s.request({action:'quote',promotion:'catalog20'})).body.price).toBe(157.6);
 const result=await s.request({action:'create',method,promotion:'catalog20',expected_amount:157.6,formData:{token:'fake-card',payer:{email:'buyer@example.com'}}});
 expect(result.body.status).toBe('pending');
 const call=s.gateway.mock.calls.find(([url,init])=>init?.method==='POST'&&!String(url).includes('/mercadopago-webhook'))!;
 const payload=JSON.parse(call[1].body as string);expect(method==='card'?payload.auto_recurring.transaction_amount:payload.transaction_amount).toBe(157.6);if(method==='card')expect(payload.back_url).toContain('promo=catalog20');
});
it('rejects an expired catalog amount before charging and never discounts monthly Club',async()=>{
 const off=setup({row:null,catalog:false});const response=await off.request({action:'create',method:'card',promotion:'catalog20',expected_amount:157.6,formData:{token:'fake',payer:{email:'buyer@example.com'}}});
 expect(response.status).toBe(409);expect(response.body.amount).toBe(197);expect(off.gateway).not.toHaveBeenCalled();
 const monthly=setup({row:null,catalog:true});expect((await monthly.request({action:'quote',promotion:'catalog20',billing_plan:'monthly-b'})).body.price).toBe(7);
});
