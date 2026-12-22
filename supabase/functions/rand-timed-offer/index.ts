import { serve } from 'https://deno.land/std@0.190.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { randTimedQuote } from '../_shared/randTimedOffer.ts';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,x-client-info,apikey,content-type','Content-Type':'application/json'};
serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method==='GET')return new Response(JSON.stringify({rand_timed_offer_version:1,minutes:20}),{headers});
 if(req.method!=='POST')return new Response('{}',{status:405,headers});
 try {
  const body=await req.json();
  const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
  const quote=await randTimedQuote(admin,{visitor:body.visitor_id,token:body.token,activate:body.activate===true});
  return new Response(JSON.stringify(quote),{headers});
 }catch(e){return new Response(JSON.stringify({error:(e as Error).message}),{status:400,headers});}
});
