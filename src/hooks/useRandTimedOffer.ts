import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
type Quote={token:string;visitor_id:string;started_at:string;expires_at:string;price:number;full_price:number;server_now:string;expired:boolean};
export function useRandTimedOffer({enabled,visitor,token,preview=false}:{enabled:boolean;visitor?:string;token?:string;preview?:boolean}) {
 const [previewStart]=useState(()=>Date.now());
 const [now,setNow]=useState(()=>Date.now());
 const query=useQuery({queryKey:['rand-timed-offer',visitor,token],enabled:enabled&&!preview&&!!(visitor||token),retry:1,staleTime:10000,refetchInterval:enabled&&!preview?30000:false,queryFn:async()=>{
  const {data,error}=await supabase.functions.invoke('rand-timed-offer',{body:token?{token}:{visitor_id:visitor,activate:true}});
  if(error||!data?.token)throw Error('Não foi possível validar a oferta. Tente novamente.');
  return {quote:data as Quote,receivedAt:Date.now()};
 }});
 useEffect(()=>{if(!enabled)return;const id=window.setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id);},[enabled]);
 const q=query.data?.quote;
 const offset=q?Date.parse(q.server_now)-query.data!.receivedAt:0;
 const deadline=preview?previewStart+20*60000:q?Date.parse(q.expires_at):0;
 const expired=!!q?.expired || (!!deadline&&now+offset>=deadline);
 const ready=!enabled||preview||!!q&&!query.isError;
 return {ready,expired,token:q?.token,refresh:query.refetch,error:query.isError,
  startedAt:preview?previewStart:q?Date.parse(q.started_at)-offset:null,
  price:(current:number)=>!enabled?current:!ready||expired?497:Math.min(preview?197:Number(q!.price),current),
 };
}
