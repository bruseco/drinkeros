import { formatBRL } from '@/lib/vipDiscount';

/** Uses the landing's existing estimate, not a guaranteed gateway quote. */
export default function RandInstallmentPrice({ cashPrice, installment, gradient, pulsing }: {
  cashPrice: number; installment: string; gradient: string; pulsing: boolean;
}) {
  const total = Number(installment.replace(',', '.')) * 12;
  return <div className="my-3 text-center">
    <p className="text-sm uppercase tracking-wider text-white/80">Em até 12x de</p>
    <p className={`my-2 text-5xl font-black bg-clip-text text-transparent sm:text-6xl${pulsing ? ' cl-price-pulse' : ''}`} style={{ backgroundImage: gradient }}>R$ {installment}</p>
    <p className="text-base text-white/85">ou <strong>{formatBRL(cashPrice)} à vista</strong></p>
    <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-white/70">Simulação com juros · total parcelado de {formatBRL(total)}. Condições finais no checkout.</p>
  </div>;
}
