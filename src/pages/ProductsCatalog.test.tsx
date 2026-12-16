import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import ProductsCatalog from "./ProductsCatalog";
const m = vi.hoisted(() => ({ promotion: true }));
vi.mock("@/components/cart/Cart", () => ({
  useCart: () => ({
    state: { items: [], club: false },
    catalogReady: true,
    catalogPromotion: m.promotion,
    annualBase: 197,
    annualPrice: m.promotion ? 157.6 : 197,
  }),
  AddToCart: ({ slug }: any) => <button>Adicionar {slug}</button>,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const product = (
        id: string,
        name: string,
        slug: string,
        price: number,
      ) => ({
        id,
        name,
        slug,
        price,
        description: null,
        cover_image_url: null,
      });
      const rows: any = {
        courses: [
          product("course", "Mixologia Avançada", "mixologia-avancada", 100),
        ],
        ebooks: [product("ebook", "E-book de Drinks", "ebook-drinks", 50)],
        combos: [
          product("rand", "RAND", "rand", 197),
          product("business", "Pacote Business", "pacote-business", 797),
        ],
        packages: [],
      };
      const q: any = {
        select: () => q,
        eq: () => q,
        gt: () => q,
        then: (resolve: any) =>
          Promise.resolve({ data: rows[table], error: null }).then(resolve),
      };
      return q;
    },
  },
}));
const show = () =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={["/produtos"]}>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <ProductsCatalog />
        </QueryClientProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
beforeEach(() => {
  m.promotion = true;
});
afterEach(cleanup);
it("shows all products, discounts eligible cards and keeps RAND/Business at regular prices", async () => {
  show();
  const title = await screen.findByRole("heading", {
    name: "Curso Mixologia Avançada",
  });
  const course = within(title.closest("article")!);
  expect(course.getByText("R$ 100,00").tagName).toBe("DEL");
  expect(course.getByText("R$ 80,00")).toBeInTheDocument();
  expect(course.getByText("20% OFF")).toBeInTheDocument();
  for (const name of ["RAND", "Pacote Business"]) {
    const card = within(
      screen.getByRole("heading", { name }).closest("article")!,
    );
    expect(card.queryByText("20% OFF")).toBeNull();
    expect(card.getByRole("button")).toBeEnabled();
  }
  expect(
    screen.getByRole("link", { name: /Quero entrar para o Clube/ }),
  ).toHaveAttribute("href", "/checkout/club/clube-anual?promo=catalog20");
  expect(screen.getByText("R$ 157,60")).toBeInTheDocument();
  expect(screen.getByText("Desconto promocional")).toBeInTheDocument();
});
it("keeps the catalog usable with normal prices when the promotion is off", async () => {
  m.promotion = false;
  show();
  const heading = await screen.findByRole("heading", {
    name: "Curso Mixologia Avançada",
  });
  const card = within(heading.closest("article")!);
  expect(card.getByText("R$ 100,00").tagName).toBe("STRONG");
  expect(screen.queryByText("Desconto promocional")).toBeNull();
  expect(screen.queryByText("20% OFF")).toBeNull();
  expect(card.getByRole("button")).toBeEnabled();
  expect(
    within(screen.getByRole("heading", {name:/Mais de 1.000 receitas/}).closest("section")!).getByText("R$ 197,00", { selector: "strong" }),
  ).toBeInTheDocument();
});
