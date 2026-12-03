import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { summarizeWordpressTom, type WordpressTomSale, type WordpressTomAllocation } from '@/lib/tomWordpressHistory';

const money = (c: number) => (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const label = (m: string) => new Date(`${m}-15T12:00:00-03:00`).toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'America/Sao_Paulo'});

export default function TomWordpressHistory() {
  const {user} = useAuth();
  const query = useQuery({
    queryKey: ['tom-wordpress-history',user?.id], enabled: !!user,
    queryFn: async () => {
      const sales: WordpressTomSale[] = [];
      // Preserve completeness if subsequent imports exceed PostgREST's page limit.
      for (let offset=0;;offset+=500) {
        const {data,error} = await (supabase.from as any)('tom_wordpress_sales')
          .select('item_id,order_id,order_date,product_id,product_name,amount_cents').order('item_id').range(offset,offset+499);
        if(error) throw error;
        sales.push(...data);
        if(data.length<500) break;
      }
      const {data:allocations,error} = await (supabase.from as any)('tom_wordpress_allocations')
        .select('product_id,numerator,denominator,basis,needs_review');
      if(error) throw error;
      return summarizeWordpressTom(sales,allocations as WordpressTomAllocation[]);
    },
  });
  return <Card><CardHeader><CardTitle>Histórico do WordPress · desde 28/02/2025</CardTitle>
    <p className="text-sm text-muted-foreground">Pedidos concluídos posteriores à última planilha do Tom. Cada mês mostra as vendas e os produtos separadamente. Pacote Drinkeros não participa: a oferta histórica não inclui cursos do Tom.</p>
  </CardHeader><CardContent className="space-y-4">
    <p className="text-sm text-muted-foreground">A prévia desconta imposto de 7% da parcela dos cursos do Tom e calcula 15% sobre o restante. Marketing: R$ 0,00. Taxas de pagamento e estornos parciais ainda não conciliados. Rateios com base no cadastro atual precisam de revisão histórica. Estes registros ainda não entram nos repasses disponíveis para quitação.</p>
    {query.data?.length ? <div className="rounded-lg border p-4"><p className="font-semibold">Prévia do histórico · após imposto e sem marketing</p>
      <p className="text-2xl font-bold">{query.data.some(m=>m.commission_cents==null)?'Rateios incompletos':money(query.data.reduce((n,m)=>n+m.commission_cents!,0))}</p>
      <p className="text-xs text-muted-foreground">Total provisório do WordPress. Não inclui os demonstrativos do Mercado Pago nem confirma o líquido final devido.</p>
    </div> : null}
    {query.isLoading && <p role="status">Carregando histórico do WordPress…</p>}
    {query.isError && <p role="alert">Não foi possível carregar o histórico do WordPress. <Button variant="link" onClick={()=>query.refetch()}>Tentar novamente</Button></p>}
    {query.data?.map(m => <details key={m.month} className="rounded-lg border p-4">
      <summary className="cursor-pointer"><span className="font-semibold">{label(m.month)}</span>
        <span className="ml-2 text-sm text-muted-foreground">{m.orders} pedidos · {m.lines.length} itens · {money(m.gross_cents)} em vendas</span>
        <span className="mt-1 block text-sm">{m.commission_cents == null ? `Comissão incompleta: ${m.unresolved} itens com rateio a confirmar` : `Tom · prévia após imposto: ${money(m.commission_cents)}`}
          {m.needs_review && ' · Revisar composição histórica dos pacotes'}</span>
      </summary>
      <div className="mt-4 overflow-x-auto"><Table><TableHeader><TableRow>
        <TableHead>Data / pedido</TableHead><TableHead>Produto</TableHead><TableHead className="text-right">Venda</TableHead>
        <TableHead className="text-right">Parcela dos cursos do Tom</TableHead><TableHead className="text-right">Tom · 15% após imposto</TableHead>
      </TableRow></TableHeader><TableBody>{m.lines.map(l=><TableRow key={l.item_id}>
        <TableCell className="whitespace-nowrap">{l.order_date.split('-').reverse().join('/')}<span className="block text-xs text-muted-foreground">Pedido {l.order_id} · item {l.item_id}</span></TableCell>
        <TableCell className="min-w-52">{l.product_name}<span className="block text-xs text-muted-foreground">{l.allocation?.basis || 'Rateio não informado'}</span></TableCell>
        <TableCell className="text-right whitespace-nowrap">{money(l.amount_cents)}</TableCell>
        <TableCell className="text-right whitespace-nowrap">{l.allocated_cents==null?'A confirmar':money(l.allocated_cents)}</TableCell>
        <TableCell className="text-right whitespace-nowrap">{l.commission_cents==null?'A confirmar':money(l.commission_cents)}</TableCell>
      </TableRow>)}</TableBody></Table></div>
      <p className="mt-3 text-xs text-muted-foreground">Imposto na parcela dos cursos: {money(m.tax_cents)}. Meses agrupados pela data do pedido do WordPress. Imposto e comissão são arredondados sobre os totais do mês; a soma dos valores por item pode diferir em centavos. Cadastro atual dos pacotes não comprova sua composição na data da venda.</p>
    </details>)}
    {query.data?.length===0 && <p className="text-sm text-muted-foreground">Nenhuma venda histórica importada.</p>}
  </CardContent></Card>;
}
