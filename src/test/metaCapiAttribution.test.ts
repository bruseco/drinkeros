// @vitest-environment node
import { webcrypto } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { fireCapiPurchaseFromWebhook } from '../../supabase/functions/_shared/metaCapi';
declare global { var Deno: { env: { get(name:string): string | undefined } }; }
afterEach(()=>vi.unstubAllGlobals());
it('sends real purchase values and original browser context, hashes identity and keeps one Purchase for webhook retries',async()=>{
 vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('Deno',{env:{get:()=> 'server-test-token'}});
 const fetcher=vi.fn().mockResolvedValue({ok:true,status:200,json:async()=>({events_received:1})});vi.stubGlobal('fetch',fetcher);
 let claimed=false;
 const db={from:(table:string)=>{
  if(table==='tracking_settings')return{select:()=>({limit:()=>({maybeSingle:async()=>({data:{facebook_pixel_enabled:true,facebook_pixel_id:'test-pixel'}})})})};
  if(table==='profiles')return{select:()=>({eq:()=>({maybeSingle:async()=>({data:{email:'buyer@example.test',full_name:'',phone:'+5511999999999'}})})})};
  if(table==='payment_tracking_contexts')return{select:()=>({eq:()=>({gt:()=>({maybeSingle:async()=>({data:{fbc:`fb.1.${Date.now()}.RealClick`,fbp:`fb.1.${Date.now()}.123456`,source_url:'https://drinkeros.com/checkout/combo/rand',client_ip:'203.0.113.12',user_agent:'Original buyer browser'}})})})})};
  if(table==='purchases')return{update:(patch:any)=>{const q:any={eq:()=>q,is:()=>q,select:()=>q,maybeSingle:async()=>{if(claimed)return{data:null};claimed=true;return{data:{created_at:'2026-12-24T10:00:00Z',meta_capi_event_time:null}};},then:(resolve:any)=>resolve({error:null})};return q;}};
  throw Error('Unexpected table');
 }};
 const args={userId:'buyer-id',transactionId:'payment-id',gateway:'mercado_pago' as const,amount:197,currency:'BRL',productName:'RAND',productType:'combo',productId:'combo-id',trackingReference:'verified-reference',buyerName:'Nome Completo'};
 await Promise.all([fireCapiPurchaseFromWebhook(db,args),fireCapiPurchaseFromWebhook(db,args)]);
 expect(fetcher).toHaveBeenCalledTimes(1);
 const event=JSON.parse(fetcher.mock.calls[0][1].body).data[0];
 expect(event.event_name).toBe('Purchase');expect(event.event_id).toBe('purchase:mercado_pago:payment-id');
 expect(event.custom_data).toMatchObject({value:197,currency:'BRL',content_ids:['combo-id'],order_id:'payment-id'});
 expect(event.user_data).toMatchObject({client_ip_address:'203.0.113.12',client_user_agent:'Original buyer browser'});
 expect(event.user_data.fbc).toContain('RealClick');expect(event.user_data.fbp).toContain('123456');
 for(const field of ['em','ph','fn','ln','external_id'])expect(event.user_data[field][0]).toMatch(/^[a-f0-9]{64}$/);
 expect(JSON.stringify(event)).not.toContain('buyer@example.test');expect(JSON.stringify(event)).not.toContain('Nome Completo');
});
