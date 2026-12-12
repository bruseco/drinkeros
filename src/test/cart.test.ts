import { describe, it, expect } from "vitest";
import {
  cartRecovery,
  parseCart,
  cartTotal,
  cartPartnerAllocation,
  verifyCartPayment,
  type CartLine,
} from "../../supabase/functions/_shared/cart";
const line = (
  slug: string,
  cents: number,
  tom = 0,
  rand = false,
): CartLine => ({
  type: "course",
  id: slug,
  slug,
  name: slug,
  amount_cents: cents,
  tom_numerator: tom,
  tom_denominator: 1,
  rand,
});
describe("multi product cart payment boundary", () => {
  it("never sends recurring subscriptions or client prices to one-time checkout", () => {
    expect(() =>
      parseCart([{ type: "club", slug: "clube-mensal-b" }]),
    ).toThrow();
    expect(
      parseCart([{ type: "course", slug: "mixologia-avancada", price: 0 }]),
    ).toEqual([{ type: "course", slug: "mixologia-avancada" }]);
  });
  it("rejects duplicate products, invalid slugs, empty and oversized carts", () => {
    for (const picks of [
      [],
      [{ type: "course", slug: "../x" }],
      [
        { type: "course", slug: "a" },
        { type: "course", slug: "a" },
      ],
      Array.from({ length: 21 }, (_, n) => ({ type: "ebook", slug: `e-${n}` })),
    ])
      expect(() => parseCart(picks)).toThrow();
  });
  it("sums cents and refuses absent/invalid prices", () => {
    expect(cartTotal([line("a", 13940), line("b", 700)])).toBe(14640);
    expect(() => cartTotal([line("a", 0)])).toThrow();
    expect(() => cartTotal([line("a", NaN)])).toThrow();
  });
  it("allocates only Tom products including a fraction of a combo, not the whole cart", () => {
    const combo = {
      ...line("business", 10000),
      type: "combo" as const,
      tom_numerator: 1194,
      tom_denominator: 2588,
    };
    const a = cartPartnerAllocation([combo, line("other", 30000)], "tom");
    expect(a.numerator / a.denominator).toBeCloseTo(
      (10000 * 1194) / 2588 / 40000,
      8,
    );
    expect(
      cartPartnerAllocation(
        [line("rand", 19700, 0, true), line("other", 10000)],
        "rand",
      ).numerator /
        29700 /
        1000000,
    ).toBeCloseTo(19700 / 29700, 8);
  });
  it("does not trust redirect approval, another order, amount or currency", () => {
    const o = { id: "order", total_cents: 10000 };
    const p = {
      external_reference: "cart:order",
      metadata: { app: "drinkeros", cart_order_id: "order" },
      currency_id: "BRL",
      transaction_amount: 100,
    };
    expect(() => verifyCartPayment(o, p)).not.toThrow();
    for (const wrong of [
      { ...p, transaction_amount: 1 },
      { ...p, currency_id: "USD" },
      { ...p, external_reference: "cart:other" },
      { ...p, metadata: { app: "nextbar", cart_order_id: "order" } },
    ])
      expect(() => verifyCartPayment(o, wrong)).toThrow();
  });
});

it("only resumes or restarts after all payment attempts are terminal failures", () => {
  const future = "2030-01-01T00:00:00Z";
  for (const statuses of [
    ["approved"],
    ["pending"],
    ["in_process"],
    ["unknown"],
    ["refunded"],
  ])
    expect(cartRecovery(future, statuses)).toEqual({
      can_resume: false,
      can_restart: false,
    });
  expect(cartRecovery(future, ["rejected"])).toEqual({
    can_resume: true,
    can_restart: false,
  });
  expect(cartRecovery("2020-01-01", [])).toEqual({
    can_resume: false,
    can_restart: true,
  });
});
