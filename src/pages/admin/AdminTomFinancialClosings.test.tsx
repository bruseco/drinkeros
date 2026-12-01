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
it('shows monthly amounts and requires explicit confirmation before recording all selected months',async()=>{
 const fixture=(month:string,amount:number)=>({month:month+'-01',status:'draft',draft_id:month==='2020-05'?'00000000-0000-0000-0000-000000000001':'00000000-0000-0000-0000-000000000002',synced_at:new Date().toISOString(),paid_at:null,report:{month,monthly:true,tom_cents:amount,net_cents:amount*5,drinkeros_cents:amount*4,lines:[],gross_cents:0,refund_cents:0,tax_base_cents:0,pix_fee_cents:0,card_fee_cents:0,tax_cents:0,adjustments_cents:0,sales_count:0,refund_count:0}});
 m.rows=[fixture('2020-05',1090),fixture('2020-06',3306)];m.rpc.mockResolvedValue({data:[],error:null});
 show();await screen.findByText('R$ 10,90');expect(screen.getByText('R$ 33,06')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Selecionar meses pendentes disponíveis'}));
 fireEvent.click(screen.getByRole('button',{name:/Registrar quitação dos selecionados/}));
 expect(m.rpc).not.toHaveBeenCalled();expect(screen.getByRole('alertdialog')).toHaveTextContent('R$ 43,96');
 fireEvent.click(screen.getByRole('button',{name:'Já quitei estes meses'}));
 await waitFor(()=>expect(m.rpc).toHaveBeenCalledWith('settle_tom_closing_months',{p_items:m.rows.map(c=>({month:c.month,draft_id:c.draft_id,tom_cents:c.report.tom_cents}))}));
});
