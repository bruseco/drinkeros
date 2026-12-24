import { useEffect, useRef, useState } from 'react';
import { Check, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import mixologia from '@/assets/landing/rand-business/mixologia-avancada.jpg';
import delivery from '@/assets/landing/rand-business/drinkdelivery.jpg';
import eventos from '@/assets/landing/rand-business/bar-eventos.jpg';
import bordo from '@/assets/landing/rand-business/bartender-bordo.jpg';

export function EmailOfferCountdown({ deadlineMs, onExpire }: { deadlineMs: number; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
  const fired = useRef(false);
  useEffect(() => {
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds && !fired.current) { fired.current = true; onExpire(); }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadlineMs, onExpire]);
  return <div className="flex flex-wrap items-center justify-center gap-3 bg-pink-600 px-4 py-3 text-white" role="timer" aria-label="Tempo restante da oferta">
    <Clock3 className="h-5 w-5" /><span className="text-sm font-semibold">Sua oferta exclusiva termina em</span>
    <strong className="tabular-nums text-2xl">{Math.floor(remaining / 60).toString().padStart(2, '0')}:{(remaining % 60).toString().padStart(2, '0')}</strong>
  </div>;
}

const courses = [
  { name: 'Mixologia Avançada', image: mixologia },
  { name: 'DrinkDelivery & Engarrafados', image: delivery },
  { name: 'Bar p/ Eventos', image: eventos },
  { name: 'Bartender a Bordo', image: bordo },
];
export default function RandEmailBusinessOffer({ price, busy, onAccept, onContinue }: {
  price: number; busy: boolean; onAccept: () => void; onContinue: () => void;
}) {
  return <section className="space-y-6">
    <div className="space-y-3 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-pink-400">Exclusivo para quem comprou o RAND</p>
      <h1 className="text-3xl font-black leading-tight sm:text-4xl">Seu próximo passo: os quatro cursos do <span className="text-pink-400">Pacote Business.</span></h1>
      <p className="text-white/70">Amplie suas possibilidades na coquetelaria com uma condição especial, sem precisar assistir ao vídeo novamente.</p>
    </div>
    <div className="grid grid-cols-2 gap-3">
      {courses.map(course => <article key={course.name} className="overflow-hidden rounded-xl border border-white/10 bg-white/5">
        <img src={course.image} alt={course.name} className="aspect-video w-full object-cover" />
        <h2 className="p-3 text-sm font-bold">{course.name}</h2>
      </article>)}
    </div>
    <div className="rounded-2xl border border-pink-500/40 bg-pink-500/10 p-5 text-center space-y-3">
      <p className="font-semibold">Pacote Business completo</p>
      <p className="text-5xl font-black text-pink-400">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(price)}</p>
      <p className="text-sm text-white/70">Compra única. Pix ou cartão; parcelamento e juros conforme as opções do Mercado Pago.</p>
      <p className="flex items-center justify-center gap-2 text-sm"><Check className="h-4 w-4 text-green-400" />12 meses de acesso aos quatro cursos</p>
      <Button size="lg" disabled={busy} onClick={onAccept} className="h-auto min-h-14 w-full whitespace-normal bg-pink-600 text-lg font-bold text-white hover:bg-pink-500">{busy ? 'Conferindo oferta…' : 'Quero o Pacote Business por R$97'}</Button>
      <p className="text-xs text-white/60">Prazo único de cinco minutos desde o primeiro acesso. Atualizar ou voltar pelo e-mail e pelo banner não reinicia o contador.</p>
    </div>
    <button onClick={onContinue} className="w-full text-center text-sm text-white/60 underline underline-offset-4">Continuar para meus cursos</button>
  </section>;
}
