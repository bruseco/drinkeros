import React from 'react';
import {renderHook,waitFor,cleanup} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {afterEach,expect,it,vi} from 'vitest';
const {invoke}=vi.hoisted(()=>({invoke:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke}}}));
const wrapper=({children}:{children:React.ReactNode})=><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}})}>{children}</QueryClientProvider>;
import {useRandTimedOffer} from './useRandTimedOffer';
afterEach(()=>{cleanup();vi.useRealTimers();vi.restoreAllMocks();invoke.mockReset();});
it('shows 497 in an already-open checkout at the server deadline without creating a payment',async()=>{
 const start=Date.now(),deadline=start+1200000;
 invoke.mockResolvedValue({data:{token:'token',price:197,full_price:497,started_at:new Date(start).toISOString(),expires_at:new Date(deadline).toISOString(),server_now:new Date(start).toISOString(),expired:false},error:null});
 const {result}=renderHook(()=>useRandTimedOffer({enabled:true,token:'token'}),{wrapper});
 await waitFor(()=>expect(result.current.ready).toBe(true));
 expect(result.current.price(197)).toBe(197);
 expect(invoke).toHaveBeenCalledWith('rand-timed-offer',{body:{token:'token'}});
 vi.spyOn(Date,'now').mockReturnValue(deadline+5000);
 await waitFor(()=>expect(result.current.expired).toBe(true),{timeout:2500});
 expect(result.current.expired).toBe(true);expect(result.current.price(197)).toBe(497);
 expect(invoke.mock.calls.every(([name])=>name==='rand-timed-offer')).toBe(true);
});
it('keeps previews out of server offer records and leaves A untouched',()=>{
 const {result}=renderHook(()=>useRandTimedOffer({enabled:true,preview:true}),{wrapper});
 expect(result.current.ready).toBe(true);expect(result.current.price(197)).toBe(197);expect(invoke).not.toHaveBeenCalled();
 const a=renderHook(()=>useRandTimedOffer({enabled:false}),{wrapper});
 expect(a.result.current.price(97)).toBe(97);expect(invoke).not.toHaveBeenCalled();
});
