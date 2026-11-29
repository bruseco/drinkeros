import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {MemoryRouter} from 'react-router-dom';
import {afterEach,beforeEach,it,expect,vi} from 'vitest';
import AdminTomFinancialClosings from './AdminTomFinancialClosings';
const m=vi.hoisted(()=>({admin:true,invoke:vi.fn(),rpc:vi.fn(),rows:[] as any[]}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({isSuperAdmin:m.admin,user:{id:'test'}})}));
vi.mock('sonner',()=>({toast:{success:vi.fn(),error:vi.fn()}}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:()=>({select:()=>({order:async()=>({data:m.rows,error:null})})}),rpc:m.rpc,functions:{invoke:m.invoke}}}));
const show=()=>render(<MemoryRouter><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><AdminTomFinancialClosings/></QueryClientProvider></MemoryRouter>);
beforeEach(()=>{m.admin=true;m.rows=[];m.invoke.mockReset().mockResolvedValue({data:{closing:{}},error:null});m.rpc.mockReset()});
afterEach(cleanup);
it('exposes a distinct Tom closing and reconciles only on explicit refresh',async()=>{
 show();expect(screen.getByText('Fechamento Tom')).toBeInTheDocument();
 expect(screen.getByText(/Mixologia Avançada e DrinkDelivery/)).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Mês do pagamento do cliente'),{target:{value:'2026-11'}});
 fireEvent.click(screen.getByRole('button',{name:'Atualizar demonstrativo'}));
 await waitFor(()=>expect(m.invoke).toHaveBeenCalledWith('tom-financial-closing',{body:{month:'2026-11'}}));
 expect(m.rpc).not.toHaveBeenCalled();
});
it('does not expose financial controls to other users',()=>{
 m.admin=false;show();expect(screen.queryByRole('button',{name:'Atualizar demonstrativo'})).toBeNull();expect(m.invoke).not.toHaveBeenCalled();
});
