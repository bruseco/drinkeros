import {beforeEach,afterEach,expect,it,vi} from 'vitest';
vi.mock('@/integrations/supabase/client',()=>({supabase:{auth:{getSession:async()=>({data:{session:null}})},rpc:vi.fn()}}));
import {trackFunnelAsync} from './funnelTracking';
const fetchMock=vi.fn();
beforeEach(()=>{const data=new Map<string,string>();vi.stubGlobal('sessionStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});vi.stubGlobal('fetch',fetchMock);fetchMock.mockReset().mockResolvedValue({ok:true});});
afterEach(()=>vi.unstubAllGlobals());
it('records v2 even if the same browser session already recorded v1, while deduplicating within v2',async()=>{
 await trackFunnelAsync('rand','pageview',{metadata:{rand_experiment:'rand-offer-v1'}});
 await trackFunnelAsync('rand','pageview',{metadata:{rand_experiment:'rand-offer-v2'}});
 await trackFunnelAsync('rand','pageview',{metadata:{rand_experiment:'rand-offer-v2'}});
 expect(fetchMock).toHaveBeenCalledTimes(2);
 const old=JSON.parse(fetchMock.mock.calls[0][1].body),current=JSON.parse(fetchMock.mock.calls[1][1].body);
 expect(current._page_key).toBe('rand');expect(current._session_id).not.toBe(old._session_id);
});
it('keeps other page funnel sessions and dedup unchanged',async()=>{
 await trackFunnelAsync('mixologia','pageview');
 await trackFunnelAsync('mixologia','pageview',{metadata:{rand_experiment:'rand-offer-v2'}});
 expect(fetchMock).toHaveBeenCalledTimes(1);
});
