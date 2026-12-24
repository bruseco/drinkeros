import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import RandEmailBusinessOffer, { EmailOfferCountdown } from './RandEmailBusinessOffer';

afterEach(() => vi.useRealTimers());
it('expires at the original deadline and does not reset when remounted', () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-24T12:00:00Z'));
  const deadlineMs = Date.now() + 300_000; const expired = vi.fn();
  const view = render(<EmailOfferCountdown deadlineMs={deadlineMs} onExpire={expired} />);
  expect(screen.getByRole('timer')).toHaveTextContent('05:00');
  act(() => vi.advanceTimersByTime(180_000));
  expect(screen.getByRole('timer')).toHaveTextContent('02:00');
  view.unmount();
  render(<EmailOfferCountdown deadlineMs={deadlineMs} onExpire={expired} />);
  expect(screen.getByRole('timer')).toHaveTextContent('02:00');
  act(() => vi.advanceTimersByTime(120_000));
  expect(screen.getByRole('timer')).toHaveTextContent('00:00'); expect(expired).toHaveBeenCalledTimes(1);
});
it('shows all four courses and the price immediately without a video gate', () => {
  const accept = vi.fn();
  render(<RandEmailBusinessOffer price={97} busy={false} onAccept={accept} onContinue={vi.fn()} />);
  expect(screen.getAllByRole('article')).toHaveLength(4);
  const button = screen.getByRole('button', { name: 'Quero o Pacote Business por R$97' });
  expect(button).toBeEnabled(); button.click(); expect(accept).toHaveBeenCalledTimes(1);
  expect(document.querySelector('iframe')).toBeNull();
});
