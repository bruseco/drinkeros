import { useCallback, useLayoutEffect, useMemo, useRef, type ComponentProps } from 'react';
import { Payment } from '@mercadopago/sdk-react';

type PaymentProps = ComponentProps<typeof Payment>;
type Props = {
  amount: number;
  payerEmail: string;
  isClub: boolean;
  clubMethod: 'card' | 'pix';
  onSubmit: PaymentProps['onSubmit'];
};

// The SDK unmounts the Brick whenever any configuration/callback reference changes.
// A ticking offer and quote refresh must not erase the buyer's payment selection.
export default function StablePaymentBrick({ amount, payerEmail, isClub, clubMethod, onSubmit }: Props) {
  const submitRef = useRef(onSubmit);
  useLayoutEffect(() => { submitRef.current = onSubmit; }, [onSubmit]);
  const submit = useCallback<PaymentProps['onSubmit']>((...args) => submitRef.current(...args), []);
  const initialization = useMemo<PaymentProps['initialization']>(() => ({
    amount,
    ...(payerEmail ? { payer: { email: payerEmail } } : {}),
  }), [amount, payerEmail]);
  const customization = useMemo<PaymentProps['customization']>(() => ({
    paymentMethods: isClub ? {
      creditCard: clubMethod === 'card' ? 'all' : undefined,
      bankTransfer: clubMethod === 'pix' ? ['pix'] : undefined,
      maxInstallments: 1,
      minInstallments: 1,
    } : {
      creditCard: 'all',
      bankTransfer: ['pix'],
      maxInstallments: 12,
      minInstallments: 1,
    },
    visual: { style: { theme: 'default' }, hideFormTitle: true },
  }), [isClub, clubMethod]);
  const ready = useCallback(() => { console.log('[MP Brick] ready'); }, []);
  const error = useCallback<NonNullable<PaymentProps['onError']>>((err) => { console.error('[Brick error]', err); }, []);
  return <Payment
    key={`brick-${amount}-${isClub ? clubMethod : 'all'}`}
    initialization={initialization}
    customization={customization}
    onReady={ready}
    onError={error}
    onSubmit={submit}
  />;
}
