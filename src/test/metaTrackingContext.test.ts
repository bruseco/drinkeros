import { expect, it, vi } from 'vitest';
import { saveMetaTrackingContext, readMetaTrackingContext } from '../../supabase/functions/_shared/metaTrackingContext';
function fixture(enabled=true) {
 const rows=new Map<string,any>(), writes=vi.fn();
 const db={from:(table:string)=>{
  if(table==='tracking_settings')return{select:()=>({limit:()=>({maybeSingle:async()=>({data:{facebook_pixel_enabled:enabled}})})})};
  let reference='';return {upsert:async(row:any,options:any)=>{writes(row,options);if(!rows.has(row.reference))rows.set(row.reference,row);return{error:null};},select:()=>({eq:(_key:string,value:string)=>{reference=value;return{gt:()=>({maybeSingle:async()=>({data:rows.get(reference)||null})})};}})};
 }};return{db,rows,writes};
}
const request=()=>new Request('https://example.test',{headers:{'x-forwarded-for':'203.0.113.12, 10.0.0.1','user-agent':'Buyer browser'}});
it('saves original browser context before payment and keeps the first idempotent reference',async()=>{
 const f=fixture(),fbc=`fb.1.${Date.now()}.RealAdClick`;
 await saveMetaTrackingContext(f.db,'order:1',{fbc,source_url:'https://drinkeros.com/rand?fbclid=RealAdClick',client_ip:'wrong'},request());
 await saveMetaTrackingContext(f.db,'order:1',{source_url:'https://drinkeros.com/other'},request());
 const saved=await readMetaTrackingContext(f.db,'order:1');
 expect(saved).toMatchObject({fbc,source_url:'https://drinkeros.com/rand',client_ip:'203.0.113.12',user_agent:'Buyer browser'});
 expect(f.writes.mock.calls[0][1]).toEqual({onConflict:'reference',ignoreDuplicates:true});
 expect(JSON.stringify(saved)).not.toContain('wrong');
});
it('does not store context for disabled tracking, missing data or untrusted source URLs',async()=>{
 for(const enabled of [false,true]){const f=fixture(enabled);
  await saveMetaTrackingContext(f.db,'ref',enabled?{source_url:'https://evil.test'}:{source_url:'https://drinkeros.com/rand'},request());
  await saveMetaTrackingContext(f.db,'ref',undefined,request());expect(f.writes).not.toHaveBeenCalled();}
});
it('tracking storage errors never block checkout, and missing reference never queries storage',async()=>{
 const db={from:()=>{throw Error('offline');}};
 await expect(saveMetaTrackingContext(db,'ref',{source_url:'https://drinkeros.com/rand'},request())).resolves.toBeUndefined();
 await expect(readMetaTrackingContext(db,'ref')).resolves.toBeNull();
 await expect(readMetaTrackingContext(db)).resolves.toBeNull();
});
