import {useEffect,useState} from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { BLACK80_END, black80Active, black80Price, type Black80Campaign } from '../../supabase/functions/_shared/black80';
export function useBlack80() {
  const query = useQuery({queryKey:['black80-campaign'],queryFn:async()=>{
    const {data,error}=await supabase.rpc('public_black80_campaign' as never);
    if(error)throw error;
    return {campaign:(data as unknown as Black80Campaign[])?.[0],receivedAt:Date.now()};
  },refetchInterval:30000,staleTime:10000,retry:1});
  const [,renderAtDeadline]=useState(0);
  const campaign=query.data?.campaign;
  useEffect(()=>{
    const estimatedNow=campaign?.server_now && query.data ? Date.parse(campaign.server_now)+Date.now()-query.data.receivedAt : Date.now();
    const remaining=Date.parse(BLACK80_END)-estimatedNow;
    if(remaining<=0)return;
    const timer=setTimeout(()=>renderAtDeadline(n=>n+1),Math.min(remaining,2147483647));
    return()=>clearTimeout(timer);
  },[campaign?.server_now,query.data?.receivedAt]);
  const now=campaign?.server_now ? Date.parse(campaign.server_now)+Date.now()-query.data!.receivedAt : Date.now();
  return {expired:now>=Date.parse(BLACK80_END),active:!query.isError && black80Active(campaign,now),loading:query.isLoading,serverOffsetMs:campaign?.server_now ? Date.parse(campaign.server_now)-query.data!.receivedAt : 0,refresh:query.refetch,
    price:(type:string,slug:string,base:number,current=base)=>black80Price(type,slug,base,current,query.isError?null:campaign,now)};
}
