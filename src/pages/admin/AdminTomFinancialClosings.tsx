import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, FileText, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { TomReport } from '../../../supabase/functions/_shared/tomClosing';
import TomWordpressHistory from '@/components/admin/TomWordpressHistory';

type Closing = {
  month: string;
  status: 'draft' | 'paid' | 'carried';
  draft_id: string;
  synced_at: string;
  paid_at: string | null;
  carried_to: string | null;
  report: TomReport;
  buyer_names?: Record<string, string>;
};
type ClosingDatabase = { public: Omit<Database['public'], 'Tables' | 'Functions'> & {
  Tables: Database['public']['Tables'] & { tom_financial_closings: {
    Row: Closing; Insert: never; Update: never; Relationships: [];
  } };
  Functions: Database['public']['Functions'] & { mark_tom_closing_paid: {
    Args: { p_month: string; p_draft_id: string }; Returns: Closing;
  }; record_tom_closing_settled: {
    Args: { p_month: string; p_draft_id: string; p_tom_cents: number }; Returns: Closing;
  }; save_tom_closing_cost: {
    Args: { p_month: string; p_description: string; p_amount_cents: number; p_cost_id?: string; p_remove?: boolean }; Returns: Closing;
  }; view_tom_closings: { Args: Record<string, never>; Returns: Closing[] } };
} };
const db = supabase as unknown as SupabaseClient<ClosingDatabase>;
const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const monthLabel = (month: string) => new Date(`${month.slice(0, 7)}-15T12:00:00-03:00`)
  .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
const dateLabel = (date: string) => new Date(date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const todayBR = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());
function suggestedMonth() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo',
    year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (name: string) => Number(parts.find(p => p.type === name)?.value);
  const date = new Date(Date.UTC(get('year'), get('month') - (get('day') >= 5 ? 2 : 3), 15));
  return date.toISOString().slice(0, 7);
}
function availableOn(month: string) {
  const [year, num] = month.split('-').map(Number);
  return `${num === 12 ? year + 1 : year}-${String(num === 12 ? 1 : num + 1).padStart(2, '0')}-05`;
}

export default function AdminTomFinancialClosings({ readOnly = false }: { readOnly?: boolean }) {
  const { isSuperAdmin, user } = useAuth();
  const [month, setMonth] = useState(() => todayBR().slice(0,7));
  const [confirm, setConfirm] = useState<Closing | null>(null);
  const [existingSettlement, setExistingSettlement] = useState(false);
  const [selectedMonths,setSelectedMonths]=useState<string[]>([]);
  const [bulkConfirm,setBulkConfirm]=useState(false);
  const [costDescription, setCostDescription] = useState('');
  const [costAmount, setCostAmount] = useState('');
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['tom-closings', readOnly ? user?.id : 'admin'], enabled: readOnly ? !!user : isSuperAdmin,
    queryFn: async (): Promise<Closing[]> => {
      if (readOnly) {
        const { data, error } = await (db.rpc as any)('view_tom_closings', {});
        if (error) throw error;
        return data ?? [];
      }
      const { data, error } = await db.from('tom_financial_closings').select('*').order('month', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const visiblePayments = query.data?.find(c => c.month.slice(0, 7) === month)?.report.lines.map(l => l.payment_id) ?? [];
  const buyers = useQuery({
    queryKey: ['tom-closing-buyers', user?.id, month, visiblePayments],
    enabled: !readOnly && isSuperAdmin && visiblePayments.length > 0,
    queryFn: async () => {
      const names: Record<string, string> = {};
      for (let offset = 0; offset < visiblePayments.length; offset += 200) {
        const { data: purchases, error } = await supabase.from('purchases')
          .select('transaction_id,buyer_name,user_id').eq('gateway', 'mercado_pago')
          .in('product_type', ['course','combo']).in('transaction_id', visiblePayments.slice(offset, offset + 200));
        if (error) throw error;
        const missing = [...new Set((purchases ?? []).filter(p => !p.buyer_name?.trim()).map(p => p.user_id).filter(Boolean))];
        const profiles = new Map<string, string>();
        if (missing.length) {
          const { data, error: profileError } = await supabase.from('profiles')
            .select('user_id,full_name').in('user_id', missing);
          if (profileError) throw profileError;
          for (const profile of data ?? []) if (profile.full_name?.trim()) profiles.set(profile.user_id, profile.full_name.trim());
        }
        for (const purchase of purchases ?? []) {
          const name = purchase.buyer_name?.trim() || profiles.get(purchase.user_id);
          if (name) names[purchase.transaction_id] = name;
        }
      }
      return names;
    },
  });
  const buyerName = (paymentId: string) => readOnly
    ? query.data?.find(c => c.month.slice(0, 7) === month)?.buyer_names?.[paymentId] || 'Nome não disponível'
    : buyers.isLoading ? 'Carregando nome…' : buyers.data?.[paymentId] || 'Nome não disponível';
  const refundStyle = 'text-orange-600 dark:text-orange-400';
  const refresh = useMutation({
    mutationFn: async (selectedMonth: string) => {
      if (readOnly) throw new Error('Acesso somente para visualização.');
      const { data, error } = await supabase.functions.invoke('tom-financial-closing', { body: { month: selectedMonth } });
      if (error) {
        const details = await error.context?.json?.().catch(() => null);
        throw new Error(details?.error || 'Não foi possível consultar o Mercado Pago. Tente novamente.');
      }
      if (data?.error || !data?.closing) throw new Error(data?.error || 'Resposta incompleta.');
    },
    onSuccess: () => { client.invalidateQueries({ queryKey: ['tom-closings'] }); toast.success('Demonstrativo atualizado com os valores do Mercado Pago.'); },
    onError: (error: Error) => toast.error(error.message),
  });
  const markPaid = useMutation({
    mutationFn: async (closing: Closing) => {
      if (readOnly) throw new Error('Acesso somente para visualização.');
      const { error } = existingSettlement
        ? await db.rpc('record_tom_closing_settled', { p_month: closing.month, p_draft_id: closing.draft_id, p_tom_cents: closing.report.tom_cents })
        : await db.rpc('mark_tom_closing_paid', { p_month: closing.month, p_draft_id: closing.draft_id });
      if (error) throw error;
    },
    onSuccess: () => { setConfirm(null); client.invalidateQueries({ queryKey: ['tom-closings'] }); toast.success('Fechamento marcado como acertado.'); },
    onError: (error: Error) => toast.error(error.message),
  });
  const saveCost = useMutation({
    mutationFn: async (cost: { month: string; description: string; cents: number; id?: string; remove?: boolean }) => {
      if (readOnly || !isSuperAdmin) throw new Error('Acesso somente para visualização.');
      const { error } = await db.rpc('save_tom_closing_cost', {
        p_month: `${cost.month}-01`, p_description: cost.description, p_amount_cents: cost.cents,
        ...(cost.id ? { p_cost_id: cost.id, p_remove: true } : {}),
      });
      if (error) throw error;
    },
    onSuccess: (_data, cost) => {
      if (!cost.remove) { setCostDescription(''); setCostAmount(''); }
      setConfirm(null);
      client.invalidateQueries({ queryKey: ['tom-closings'] });
      toast.success(cost.remove ? 'Custo removido do demonstrativo.' : 'Custo adicionado e saldo recalculado.');
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const settleMonths=useMutation({
    mutationFn:async(items:Closing[])=>{
      const {error}=await (db.rpc as any)('settle_tom_closing_months',{p_items:items.map(c=>({month:c.month,draft_id:c.draft_id,tom_cents:c.report.tom_cents}))});
      if(error)throw error;
    },
    onSuccess:()=>{setBulkConfirm(false);setSelectedMonths([]);setConfirm(null);client.invalidateQueries({queryKey:['tom-closings']});toast.success('Todos os meses selecionados foram marcados como acertados.');},
    onError:(error:Error)=>toast.error(error.message),
  });
  const selectedClosings=(query.data??[]).filter(c=>c.status==='draft'&&selectedMonths.includes(c.month));
  const selectedTotal=selectedClosings.reduce((n,c)=>n+c.report.tom_cents,0);
  const selectable=(query.data??[]).filter(c=>c.status==='draft'&&todayBR()>=availableOn(c.month)&&c.report.net_cents>=0);
  if (!readOnly && !isSuperAdmin) return <Navigate to="/admin" replace />;
  const closing = query.data?.find(c => c.month.slice(0, 7) === month);
  const report = closing?.report;
  const paid = closing != null && closing.status !== 'draft';
  const eligible = /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) && todayBR() >= availableOn(month);
  const stale = !closing || Date.now() - new Date(closing.synced_at).getTime() > 10 * 60 * 1000;
  const adjustments = report?.lines.filter(l => l.adjustment) ?? [];
  const sales = report?.lines.filter(l => !l.adjustment) ?? [];
  const selectMonth = (value: string) => { setMonth(value); setConfirm(null); setExistingSettlement(false); setCostDescription(''); setCostAmount(''); refresh.reset(); };
  const busy = refresh.isPending || markPaid.isPending || saveCost.isPending || settleMonths.isPending;
  const stepMonth = (direction: number) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
    const [year, number] = month.split('-').map(Number);
    selectMonth(new Date(Date.UTC(year, number - 1 + direction, 15)).toISOString().slice(0, 7));
  };

  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex items-center gap-3"><FileText className="h-7 w-7 text-primary" />
      <div>{!readOnly && <Link to="/admin/fechamentos" className="text-sm text-muted-foreground hover:text-primary">← Todos os parceiros</Link>}
        <h1 className="text-2xl font-bold sm:text-3xl">Fechamento Tom</h1>
        <p className="text-muted-foreground">Tom · demonstrativo mensal e controle dos repasses</p></div>
    </div>
    {closing?.status === 'paid' && <div role="status" aria-label="Fechamento acertado" className="ml-auto inline-flex shrink-0 -rotate-6 items-center gap-2 rounded-lg border-4 border-emerald-600 bg-emerald-500/10 px-4 py-2 text-lg font-black uppercase tracking-widest text-emerald-700 dark:border-emerald-400 dark:text-emerald-400 sm:text-xl">
      <CheckCircle2 className="h-6 w-6" aria-hidden="true" />Acertado
    </div>}
    </div>
    <Card><CardContent className="flex flex-wrap items-end gap-4 pt-6">
      <div className="space-y-2"><Label htmlFor="closing-month">Mês do pagamento do cliente</Label>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Mês anterior" disabled={!month || busy} onClick={() => stepMonth(-1)}><ChevronLeft className="h-4 w-4" /></Button>
          <Input id="closing-month" className="min-w-0" type="month" value={month} disabled={busy} onChange={e => selectMonth(e.target.value)} />
          <Button type="button" variant="outline" size="icon" aria-label="Próximo mês" disabled={!month || busy} onClick={() => stepMonth(1)}><ChevronRight className="h-4 w-4" /></Button>
        </div></div>
      {!readOnly && <Button variant="outline" disabled={!month || paid || busy} onClick={() => refresh.mutate(month)}>
        {refresh.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
        {refresh.isPending ? 'Consultando Mercado Pago…' : 'Atualizar demonstrativo'}</Button>}
      {closing && <Badge variant={paid ? 'default' : 'secondary'}>{closing.status === 'carried' ? 'Compensado' : paid ? 'Acertado' : 'Pendente'}</Badge>}
    </CardContent></Card>
    <p className="text-sm text-muted-foreground">Mixologia Avançada e DrinkDelivery. Combos rateados pelo preço cadastrado dos produtos. Valores abaixo representam apenas a parcela desses cursos; 15% do líquido para o Tom. Cada demonstrativo mostra somente o próprio mês. O histórico permite selecionar e quitar vários meses juntos, sem acumular os anteriores em cada linha. Datas no horário de Brasília. O fechamento fica disponível no dia 5 do mês seguinte.</p>
    {query.isLoading && <Loader2 className="h-6 w-6 animate-spin" aria-label="Carregando fechamentos" />}
    {query.isError && <Alert variant="destructive"><AlertDescription>Não foi possível carregar os fechamentos.
      <Button variant="link" onClick={() => query.refetch()}>Tentar novamente</Button></AlertDescription></Alert>}
    {refresh.isError && <Alert variant="destructive"><AlertDescription>{refresh.error.message} O fechamento não pode ser acertado até uma atualização completa.</AlertDescription></Alert>}
    {!closing && !query.isLoading && !query.isError && <Card><CardContent className="py-10 text-center text-muted-foreground">
      Atualize o demonstrativo para consultar as vendas, taxas e estornos de {month ? monthLabel(month) : 'um mês'}.
    </CardContent></Card>}
    {report && <>
      <Card><CardHeader><CardTitle>Composição dos combos e rateio</CardTitle></CardHeader><CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Somamos os preços cadastrados dos produtos e calculamos a participação dos dois cursos do Tom. Essa proporção é aplicada à venda, às taxas e aos estornos antes do imposto e da divisão. A composição fica registrada no demonstrativo e é preservada nos próximos acertos.</p>
        {report.lines.filter(l=>l.allocation?.components?.length).map(l=><details key={l.payment_id} className="rounded-lg border p-3"><summary className="cursor-pointer font-medium">{l.allocation!.label} · pagamento {l.payment_id} · parcela dos cursos do Tom {((l.allocation!.numerator/l.allocation!.denominator)*100).toFixed(2)}%</summary>
         <p className="mt-3 text-sm">Venda total: {brl(l.allocation!.payment_gross_cents ?? 0)} · parcela bruta incluída: {brl(l.gross_cents)}</p>
         <ul className="mt-2 space-y-1 text-sm">{l.allocation!.components.map(c=><li key={c.type+c.id}>{c.name} · peso {brl(c.weight_cents)}{c.tom?' · Tom':''}</li>)}</ul>
        </details>)}
        {!report.lines.some(l=>l.allocation?.components?.length)&&<p className="text-sm text-muted-foreground">Nenhum combo neste demonstrativo.</p>}
      </CardContent></Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[['Faturamento bruto', report.gross_cents], ['Saldo líquido', report.net_cents],
          ['Tom · 15%', report.tom_cents], ['Drinkeros · 85%', report.drinkeros_cents]].map(([label, value]) =>
          <Card key={String(label)}><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-bold">{brl(Number(value))}</CardContent></Card>)}
      </div>
      <Card><CardHeader><CardTitle>Demonstrativo · {monthLabel(month)}</CardTitle></CardHeader><CardContent>
        <dl className="space-y-3 text-sm">
          {[
            ['Faturamento bruto', report.gross_cents], ['Estornos do período', -report.refund_cents],
            ['Faturamento após estornos · base do imposto', report.tax_base_cents],
            ['Taxas reais de Pix', -report.pix_fee_cents], ['Taxas reais de cartão', -report.card_fee_cents],
            ['Imposto · 7% sobre o faturamento após estornos', -report.tax_cents],
            ...(report.extra_costs ?? []).map(cost => [`Custo extra · ${cost.description}${cost.carried ? ` (${monthLabel(cost.month)})` : ''}`, -cost.amount_cents]),
            ['Ajustes de períodos já acertados', report.adjustments_cents], ['Saldo líquido para divisão', report.net_cents],
          ].map(([label, value]) => <div key={String(label)} className="flex justify-between gap-4 border-b pb-2">
            <dt>{label}</dt><dd className="whitespace-nowrap font-medium">{brl(Number(value))}</dd></div>)}
        </dl>
        {!readOnly && !paid && <div className="mt-6 space-y-4 rounded-lg border p-4">
          <h3 className="font-semibold">Custos extras</h3>
          <p className="text-sm text-muted-foreground">Adicione as despesas deste mês. Elas são descontadas antes da divisão de 15% e 85%, sem alterar a base do imposto.</p>
          <form className="flex flex-wrap items-end gap-3" onSubmit={event => {
            event.preventDefault();
            const normalized = costAmount.trim().replace(',', '.');
            const parts = normalized.split('.');
            const cents = /^\d+(?:\.\d{1,2})?$/.test(normalized)
              ? Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2, '0')) : NaN;
            if (!costDescription.trim() || !Number.isSafeInteger(cents) || cents <= 0) {
              toast.error('Informe a descrição e um valor positivo, com até duas casas decimais.'); return;
            }
            saveCost.mutate({ month, description: costDescription.trim(), cents });
          }}>
            <div className="min-w-40 flex-1 space-y-2"><Label htmlFor="cost-description">Descrição do custo</Label>
              <Input id="cost-description" placeholder="Ex.: ManyChat" maxLength={160} value={costDescription} disabled={busy} onChange={e => setCostDescription(e.target.value)} /></div>
            <div className="w-40 space-y-2"><Label htmlFor="cost-amount">Valor (R$)</Label>
              <Input id="cost-amount" inputMode="decimal" placeholder="0,00" value={costAmount} disabled={busy} onChange={e => setCostAmount(e.target.value)} /></div>
            <Button type="submit" disabled={busy}><Plus className="mr-2 h-4 w-4" />Adicionar custo</Button>
          </form>
          {(report.extra_costs ?? []).filter(cost => cost.month === month).map(cost => <div key={cost.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{cost.description} · {brl(cost.amount_cents)}</span>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remover custo ${cost.description}`} disabled={busy}
              onClick={() => saveCost.mutate({ month, description: cost.description, cents: cost.amount_cents, id: cost.id, remove: true })}><Trash2 className="h-4 w-4" /></Button>
          </div>)}
        </div>}
        <p className="mt-4 text-xs text-muted-foreground">{report.sales_count} vendas com saldo · {report.refund_count} vendas com estorno neste mês.
          Taxas consultadas em {dateLabel(closing.synced_at)}. Ajustes também consideram devoluções de taxas informadas pelo Mercado Pago.</p>
        {closing.status === 'carried' ? <p className="mt-4 text-sm">Saldo compensado no fechamento de {monthLabel(closing.carried_to!)}.</p> : paid ? <p className="mt-4 flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4" />
          Acertado em {dateLabel(closing.paid_at!)}. Este demonstrativo está preservado; alterações posteriores entram no próximo fechamento.</p>
          : readOnly ? <p className="mt-4 text-sm text-muted-foreground">Fechamento pendente. A atualização e o registro dos repasses são feitos pela administração.</p> : <div className="mt-5 space-y-3">
            {!eligible && <p className="text-sm text-muted-foreground">Disponível para acerto a partir de {availableOn(month).split('-').reverse().join('/')}.</p>}
            {stale && <p className="text-sm text-muted-foreground">Para um novo repasse, atualize o demonstrativo. Se estes valores já foram acertados, registre o acerto preservando o demonstrativo salvo.</p>}
            {report.net_cents < 0 && <Alert><AlertDescription>Os ajustes superaram as vendas. Mantenha este mês pendente para compensar o saldo no próximo fechamento.</AlertDescription></Alert>}
            <Button disabled={!eligible || busy || refresh.isError || report.net_cents < 0} onClick={() => { setExistingSettlement(stale); setConfirm(closing); }}>
              {markPaid.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Marcar como acertado</Button>
            <p className="text-xs text-muted-foreground">Esse botão registra que os repasses foram feitos. Ele não transfere dinheiro.</p>
          </div>}
      </CardContent></Card>
      {adjustments.length > 0 && <Card><CardHeader><CardTitle>Ajustes de períodos já acertados</CardTitle></CardHeader><CardContent>
        <Table><TableHeader><TableRow><TableHead>Mês original</TableHead><TableHead>Comprador</TableHead><TableHead>Pagamento</TableHead><TableHead className="text-right">Ajuste líquido</TableHead></TableRow></TableHeader>
          <TableBody>{adjustments.map(l => <TableRow key={l.payment_id} className={l.refund_cents > 0 ? refundStyle : undefined}><TableCell>{monthLabel(l.original_month)}{l.carried && <span className="block text-xs text-muted-foreground">Saldo de mês pendente</span>}</TableCell>
            <TableCell className="min-w-40 font-medium">{buyerName(l.payment_id)}</TableCell>
            <TableCell>{l.payment_id}<span className="block text-xs text-muted-foreground">{l.allocation?.label} · Parcela Tom: {((l.allocation?.numerator ?? 1)/(l.allocation?.denominator ?? 1)*100).toFixed(2)}%</span></TableCell><TableCell className="text-right">{brl(l.delta_cents)}</TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>}
      <Card><CardHeader><CardTitle>Vendas e estornos do mês</CardTitle></CardHeader><CardContent>
        {buyers.isError && <p role="alert" className="mb-3 text-sm text-muted-foreground">Não foi possível carregar os nomes dos compradores. <Button variant="link" onClick={() => buyers.refetch()}>Tentar novamente</Button></p>}
        <Table><TableHeader><TableRow><TableHead>Comprador</TableHead><TableHead>Pagamento</TableHead><TableHead>Data</TableHead><TableHead>Meio</TableHead>
          <TableHead className="text-right">Bruto</TableHead><TableHead className="text-right">Estorno</TableHead><TableHead className="text-right">Taxa</TableHead></TableRow></TableHeader>
          <TableBody>{sales.map(l => <TableRow key={l.payment_id} className={l.refund_cents > 0 ? refundStyle : undefined}>
            <TableCell className="min-w-40 font-medium">{buyerName(l.payment_id)}{l.refund_cents > 0 && <span className="mt-1 block text-xs font-semibold text-orange-700 dark:text-orange-300">{l.refund_cents < l.gross_cents ? 'Estorno parcial' : 'Estornado'}</span>}</TableCell>
            <TableCell>{l.payment_id}<span className="block text-xs text-muted-foreground">{l.allocation?.label} · Parcela Tom: {((l.allocation?.numerator ?? 1)/(l.allocation?.denominator ?? 1)*100).toFixed(2)}%</span></TableCell><TableCell className="whitespace-nowrap">{dateLabel(l.paid_at)}</TableCell>
            <TableCell>{l.method === 'pix' ? 'Pix' : 'Cartão'}</TableCell><TableCell className="text-right whitespace-nowrap">{brl(l.gross_cents)}</TableCell>
            <TableCell className="text-right whitespace-nowrap">{brl(l.refund_cents)}</TableCell><TableCell className="text-right whitespace-nowrap">{brl(l.fee_cents)}</TableCell></TableRow>)}</TableBody></Table>
        {!sales.length && <p className="py-4 text-sm text-muted-foreground">Sem pagamentos destes cursos neste mês.</p>}
      </CardContent></Card>
    </>}
    <Card><CardHeader><CardTitle>Histórico de fechamentos</CardTitle><p className="text-sm text-muted-foreground">Valor do Tom em cada mês, sem acumular meses anteriores.</p></CardHeader><CardContent>
      {!readOnly&&<div className="mb-4 flex flex-wrap items-center gap-3">
       <Button variant="outline" disabled={busy||!selectable.length} onClick={()=>setSelectedMonths(selectable.map(c=>c.month))}>Selecionar meses pendentes disponíveis</Button>
       <Button disabled={busy||!selectedClosings.length} onClick={()=>setBulkConfirm(true)}>Registrar quitação dos selecionados · {brl(selectedTotal)}</Button>
      </div>}
      <Table><TableHeader><TableRow>{!readOnly&&<TableHead>Selecionar</TableHead>}<TableHead>Mês</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Tom · valor do mês</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>{query.data?.map(c => <TableRow key={c.month}>
          {!readOnly&&<TableCell><input type="checkbox" aria-label={`Selecionar ${monthLabel(c.month)}`} checked={c.status==='draft'&&selectedMonths.includes(c.month)} disabled={busy||!selectable.some(item=>item.month===c.month)} onChange={event=>setSelectedMonths(prev=>event.target.checked?[...prev,c.month]:prev.filter(m=>m!==c.month))}/></TableCell>}
          <TableCell>{monthLabel(c.month)}</TableCell><TableCell>{c.status==='paid'?<span className="inline-flex items-center gap-1 font-semibold text-emerald-600"><CheckCircle2 className="h-4 w-4"/>Acertado</span>:c.status==='carried'?'Compensado':'Pendente'}</TableCell>
          <TableCell className="text-right whitespace-nowrap">{brl(c.report.tom_cents)}</TableCell><TableCell><Button variant="ghost" size="sm" disabled={busy} onClick={() => selectMonth(c.month.slice(0, 7))}>Abrir</Button></TableCell></TableRow>)}</TableBody></Table>
      {!query.data?.length && <p className="py-4 text-sm text-muted-foreground">Nenhum fechamento registrado.</p>}
    </CardContent></Card>
    {!readOnly && <TomWordpressHistory />}
    <AlertDialog open={bulkConfirm} onOpenChange={open=>{if(!settleMonths.isPending)setBulkConfirm(open)}}>
     <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirmar quitação de {selectedClosings.length} meses?</AlertDialogTitle>
      <AlertDialogDescription>Confirme somente depois de pagar ao Tom o total de {brl(selectedTotal)}. Isso registra o acerto de cada mês selecionado e não transfere dinheiro.</AlertDialogDescription></AlertDialogHeader>
      <ul className="max-h-60 space-y-2 overflow-auto text-sm">{selectedClosings.map(c=><li key={c.month} className="flex justify-between gap-4"><span>{monthLabel(c.month)}</span><strong>{brl(c.report.tom_cents)}</strong></li>)}</ul>
      <AlertDialogFooter><AlertDialogCancel disabled={settleMonths.isPending}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={settleMonths.isPending} onClick={event=>{event.preventDefault();settleMonths.mutate(selectedClosings)}}>Já quitei estes meses</AlertDialogAction></AlertDialogFooter>
     </AlertDialogContent>
    </AlertDialog>
    <AlertDialog open={!!confirm} onOpenChange={open => { if (!open && !markPaid.isPending) setConfirm(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{existingSettlement ? 'Registrar acerto já realizado' : 'Confirmar os repasses'} de {confirm && monthLabel(confirm.month)}?</AlertDialogTitle>
        <AlertDialogDescription>Confirme apenas se os valores já foram acertados: Tom {confirm && brl(confirm.report.tom_cents)} e Drinkeros {confirm && brl(confirm.report.drinkeros_cents)}.
          {existingSettlement && ' Este registro confirma um acerto já realizado fora do sistema, sem atualizar ou recalcular os valores salvos.'}
          {' '}O demonstrativo será preservado e estornos posteriores serão ajustados no próximo fechamento.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel disabled={markPaid.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={markPaid.isPending} onClick={e => { e.preventDefault(); if (confirm) markPaid.mutate(confirm); }}>
            {markPaid.isPending ? 'Registrando…' : 'Os repasses foram acertados'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
