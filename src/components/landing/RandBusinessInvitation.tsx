import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sparkles, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export default function RandBusinessInvitation() {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(false);
  const enabled = !!user && !isLoading && /^\/app(?:\/|$)/.test(pathname);
  const { data } = useQuery({
    queryKey: ['rand-business-invitation', user?.id],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('rand-upsell', { body: { action: 'invitation' } });
      if (error || !data?.eligible) return null;
      return data as { eligible: true; ref: string; discount_percent: number };
    },
    staleTime: 60_000,
    retry: false,
  });
  const key = data && user ? `drinkeros:rand-business-dismissed:${user.id}:${data.ref}` : '';
  useEffect(() => {
    try { setDismissed(!!key && localStorage.getItem(key) === '1'); }
    catch { setDismissed(false); }
  }, [key]);
  if (!enabled || !data || dismissed) return null;
  const close = () => { setDismissed(true); try { localStorage.setItem(key, '1'); } catch { /* Optional display preference. */ } };
  return <aside aria-label="Oferta exclusiva do Pacote Business" className="fixed bottom-24 left-4 right-4 z-40 rounded-2xl border border-pink-400/50 bg-zinc-950 p-5 text-white shadow-2xl sm:left-auto sm:w-80">
    <button aria-label="Fechar oferta do Business" onClick={close} className="absolute right-2 top-2 rounded-full p-2 text-white/70 hover:bg-white/10"><X className="h-4 w-4" /></button>
    <Sparkles className="mb-3 h-6 w-6 text-pink-400" />
    <p className="pr-5 text-xs font-bold uppercase tracking-wider text-pink-400">Só para quem comprou o RAND</p>
    <h2 className="mt-2 text-xl font-black">Seu próximo passo nos cursos profissionais</h2>
    <p className="mt-2 text-sm text-white/75">Aproveite {data.discount_percent > 0 ? `${data.discount_percent}% de desconto no` : 'uma oferta exclusiva para o'} Pacote Business.</p>
    <p className="mt-2 text-xs text-white/60">O prazo único de cinco minutos começa ao abrir a oferta.</p>
    <Link to={`/rand/oferta-business?ref=${encodeURIComponent(data.ref)}`} className="mt-4 block rounded-xl bg-pink-600 px-4 py-3 text-center font-bold hover:bg-pink-500">Ver minha oportunidade</Link>
  </aside>;
}
