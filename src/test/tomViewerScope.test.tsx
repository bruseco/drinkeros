import {render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter,useLocation} from 'react-router-dom';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {beforeEach,it,expect,vi} from 'vitest';
const state=vi.hoisted(()=>({user:{id:'tom'} as {id:string}|null,allowed:true,error:null as Error|null}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({user:state.user,isLoading:false,signOut:vi.fn()})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:async()=>({data:state.allowed,error:state.error})}}));
vi.mock('@/pages/admin/AdminTomFinancialClosings',()=>({default:({readOnly}:{readOnly:boolean})=><p>{readOnly?'Consulta Tom':'Edição Tom'}</p>}));
import {TomViewerScope} from '../pages/TomClosingViewer';
function Location(){return <p>{useLocation().pathname}</p>}
function mount(path:string){return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><MemoryRouter initialEntries={[path]}><Location/><TomViewerScope><p>Área normal</p></TomViewerScope></MemoryRouter></QueryClientProvider>)}
beforeEach(()=>{state.user={id:'tom'};state.allowed=true;state.error=null});
it('redirects Tom from admin and RAND paths directly to his read-only statement',async()=>{
 mount('/admin/fechamentos/rand');
 await screen.findByText('Consulta Tom');expect(screen.getByText('/admin/fechamentos/tom')).toBeTruthy();expect(screen.queryByText('Área normal')).toBeNull();
});
it('does not redirect an ordinary user into Tom statements',async()=>{
 state.allowed=false;mount('/admin');await screen.findByText('Área normal');expect(screen.queryByText('Consulta Tom')).toBeNull();
});
it('fails closed when the access check fails',async()=>{
 state.error=new Error('falha');mount('/admin/fechamentos/tom');
 await waitFor(()=>expect(screen.getByText('Área normal')).toBeTruthy());expect(screen.queryByText('Consulta Tom')).toBeNull();
});
