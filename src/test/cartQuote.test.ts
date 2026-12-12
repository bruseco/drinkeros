import { it, expect } from "vitest";
import { quoteCart } from "../../supabase/functions/_shared/cartQuote";
function fixture(vip = false) {
  const course = (id: string, slug: string, price: number) => ({
    id,
    slug,
    name: slug,
    price,
    is_active: true,
    is_available_for_sale: true,
    is_free: false,
  });
  const rows: Record<string, any[]> = {
    courses: [
      course("mix", "mixologia-avancada", 797),
      course("delivery", "drinkdelivery-engarrafados", 397),
      course("bar", "bar-para-eventos", 997),
      course("rick", "bartender-a-bordo", 397),
    ],
    ebooks: [],
    packages: [],
    combos: [course("business", "business", 497)],
    combo_courses: ["mix", "delivery", "bar", "rick"].map((course_id) => ({
      combo_id: "business",
      course_id,
    })),
    combo_ebooks: [],
    course_packages: [],
    user_plans: [{ user_id: "buyer", discount_intro_started_at: null }],
  };
  const db = {
    rpc: async (name: string) => ({
      data:
        name === "get_user_plan_v2"
          ? vip
            ? "socio"
            : "free"
          : [{ enabled: false }],
      error: null,
    }),
    from: (table: string) => {
      let result = rows[table] || [];
      const q: any = {
        select: () => q,
        eq: (key: string, value: unknown) => {
          result = result.filter((r) => r[key] === value);
          return q;
        },
        in: (key: string, values: unknown[]) => {
          result = result.filter((r) => values.includes(r[key]));
          return q;
        },
        maybeSingle: async () => ({ data: result[0] || null, error: null }),
        then: (resolve: any) =>
          Promise.resolve({ data: result, error: null }).then(resolve),
      };
      return q;
    },
  };
  return { db, rows };
}
it("quotes authoritative prices and freezes the four-course Tom proportion", async () => {
  const { db } = fixture();
  const q = await quoteCart(db, "buyer", [
    { type: "combo", slug: "business", amount_cents: 1 },
  ]);
  expect(q.total_cents).toBe(49700);
  expect(q.items[0]).toMatchObject({
    tom_numerator: 119400,
    tom_denominator: 258800,
  });
  expect(q.quote_id).toHaveLength(64);
});
it("applies the existing VIP rule on the server and rejects unavailable products", async () => {
  const { db, rows } = fixture(true);
  expect(
    (
      await quoteCart(db, "buyer", [
        { type: "course", slug: "mixologia-avancada" },
      ])
    ).total_cents,
  ).toBe(15940);
  rows.courses[0].is_available_for_sale = false;
  await expect(
    quoteCart(db, "buyer", [{ type: "course", slug: "mixologia-avancada" }]),
  ).rejects.toThrow("não disponível");
});
it("refuses to sell a course twice through its combo", async () => {
  const { db } = fixture();
  await expect(
    quoteCart(db, "buyer", [
      { type: "combo", slug: "business" },
      { type: "course", slug: "mixologia-avancada" },
    ]),
  ).rejects.toThrow("repetidos");
});
