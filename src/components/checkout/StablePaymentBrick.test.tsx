import React, { useEffect, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const sdk = vi.hoisted(() => ({ creates: vi.fn(), unmounts: vi.fn(), latest: null as any }));
vi.mock('@mercadopago/sdk-react', () => ({ Payment: (props: any) => {
  sdk.latest = props;
  const [selected, select] = useState(false);
  // Match the installed SDK's lifecycle dependencies; a reset erases entered data.
  useEffect(() => {
    sdk.creates(); select(false);
    return () => { sdk.unmounts(); };
  }, [props.initialization, props.customization, props.onReady, props.onError, props.onSubmit, props.onBinChange]);
  return <button onClick={() => select(true)}>{selected ? 'Cartão selecionado' : 'Selecionar cartão'}</button>;
} }));
import StablePaymentBrick from './StablePaymentBrick';
afterEach(() => { cleanup(); sdk.creates.mockClear(); sdk.unmounts.mockClear(); });
it('preserves payment selection across countdown ticks and submits with the latest checkout state', async () => {
  const oldSubmit = vi.fn().mockResolvedValue(undefined), latestSubmit = vi.fn().mockResolvedValue(undefined);
  const props = { amount: 197, payerEmail: 'buyer@example.test', isClub: false, clubMethod: 'card' as const };
  const { rerender } = render(<StablePaymentBrick {...props} onSubmit={oldSubmit} />);
  fireEvent.click(screen.getByText('Selecionar cartão'));
  for (let tick = 0; tick < 25; tick++) rerender(<StablePaymentBrick {...props} onSubmit={latestSubmit} />);
  expect(screen.getByText('Cartão selecionado')).toBeTruthy();
  expect(sdk.creates).toHaveBeenCalledTimes(1); expect(sdk.unmounts).not.toHaveBeenCalled();
  const data = { formData: { payment_method_id: 'pix' } };
  await sdk.latest.onSubmit(data);
  expect(oldSubmit).not.toHaveBeenCalled(); expect(latestSubmit).toHaveBeenCalledWith(data);
});
it('recreates the form when the confirmed amount changes at expiry, retaining real installment and Pix settings', () => {
  const props = { payerEmail: '', isClub: false, clubMethod: 'card' as const, onSubmit: vi.fn().mockResolvedValue(undefined) };
  const { rerender } = render(<StablePaymentBrick {...props} amount={197} />);
  rerender(<StablePaymentBrick {...props} amount={497} />);
  expect(sdk.creates).toHaveBeenCalledTimes(2); expect(sdk.unmounts).toHaveBeenCalledTimes(1);
  expect(sdk.latest.initialization.amount).toBe(497);
  expect(sdk.latest.customization.paymentMethods).toEqual({ creditCard: 'all', bankTransfer: ['pix'], maxInstallments: 12, minInstallments: 1 });
});
it('keeps the existing club card and Pix restrictions', () => {
  const props = { amount: 87, payerEmail: '', isClub: true, onSubmit: vi.fn().mockResolvedValue(undefined) };
  const { rerender } = render(<StablePaymentBrick {...props} clubMethod="card" />);
  expect(sdk.latest.customization.paymentMethods).toEqual({ creditCard: 'all', bankTransfer: undefined, maxInstallments: 1, minInstallments: 1 });
  rerender(<StablePaymentBrick {...props} clubMethod="pix" />);
  expect(sdk.latest.customization.paymentMethods).toEqual({ creditCard: undefined, bankTransfer: ['pix'], maxInstallments: 1, minInstallments: 1 });
});
