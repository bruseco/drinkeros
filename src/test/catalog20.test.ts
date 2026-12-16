import { it, expect } from "vitest";
import {
  catalog20Eligible,
  catalog20Price,
} from "../../supabase/functions/_shared/catalog20";
it("applies exactly 20% to catalog products, keeping a better existing price", () => {
  expect(catalog20Price("course", "mixologia-avancada", 797, 797, true)).toBe(
    637.6,
  );
  expect(catalog20Price("ebook", "guia", 67, 67, true)).toBe(53.6);
  expect(catalog20Price("course", "mixologia-avancada", 797, 159.4, true)).toBe(
    159.4,
  );
  expect(catalog20Price("course", "mixologia-avancada", 797, 797, false)).toBe(
    797,
  );
});
it("preserves RAND, Business and the monthly subscription while including annual Club", () => {
  for (const [type, slug] of [
    ["course", "classicos-destilados"],
    ["combo", "rand"],
    ["combo", "pacote-business"],
    ["club", "clube-mensal-b"],
  ]) {
    expect(catalog20Eligible(type, slug)).toBe(false);
    expect(catalog20Price(type, slug, 197, 197, true)).toBe(197);
  }
  expect(catalog20Price("club", "clube-anual", 197, 197, true)).toBe(157.6);
  expect(catalog20Price("club", "clube-anual", 197, 87, true)).toBe(87);
});
