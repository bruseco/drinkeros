import { HelmetProvider } from "react-helmet-async";
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import CartPage, { CartProvider, CartShortcut, AddToCart } from "./Cart";
const m = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "buyer" } }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: m.invoke } },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const lines = [
  {
    id: "course",
    type: "course",
    slug: "a",
    name: "Curso A",
    amount_cents: 1000,
  },
  {
    id: "ebook",
    type: "ebook",
    slug: "b",
    name: "E-book B",
    amount_cents: 2000,
  },
];
const show = (path = "/carrinho") =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <QueryClientProvider
          client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
          }
        >
          <CartProvider>
            <CartPage />
          </CartProvider>
        </QueryClientProvider>
      </MemoryRouter>
    </HelmetProvider>,
  );
beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) || null,
    setItem: (k: string, v: string) => storage.set(k, v),
    clear: () => storage.clear(),
  });
  localStorage.setItem(
    "drinkeros:cart:v1",
    JSON.stringify({
      items: lines.map(({ type, slug }) => ({ type, slug })),
      club: true,
    }),
  );
  m.invoke.mockReset().mockImplementation((_name, options) =>
    Promise.resolve({
      data:
        options.method === "GET"
          ? { enabled: true }
          : options.body.action === "quote"
            ? { items: lines, total_cents: 3000, quote_id: "quote" }
            : { status: "approved", items: [lines[0]], total_cents: 1000 },
      error: null,
    }),
  );
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
it("keeps recurring authorization separate from the one-time total", async () => {
  show();
  await screen.findByText("Total dos produtos: R$ 30,00");
  expect(screen.getByRole("link", { name: /Autorizar Clube/ })).toHaveAttribute(
    "href",
    "/checkout/club/clube-mensal-b",
  );
  expect(
    screen.getByRole("button", { name: "Pagar produtos juntos" }),
  ).toBeEnabled();
  expect(
    m.invoke.mock.calls.filter(([, o]) => o.body?.action === "pay"),
  ).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Remover Curso A" }));
  await waitFor(() =>
    expect(
      JSON.parse(localStorage.getItem("drinkeros:cart:v1")!).items,
    ).toHaveLength(1),
  );
});
it("clears only the confirmed paid products and preserves the pending Club and other items", async () => {
  show("/carrinho?pedido=order&status=approved");
  await screen.findByText("Pagamento dos produtos aprovado");
  await waitFor(() =>
    expect(JSON.parse(localStorage.getItem("drinkeros:cart:v1")!)).toEqual({
      items: [{ type: "ebook", slug: "b" }],
      club: true,
    }),
  );
});
it("does not trust an approved redirect if server status is pending", async () => {
  m.invoke.mockImplementation((_n, o) =>
    Promise.resolve({
      data: o.method === "GET" ? { enabled: true } : { status: "pending" },
      error: null,
    }),
  );
  show("/carrinho?pedido=order&status=approved");
  await screen.findByText("Conferindo seu pagamento");
  expect(screen.queryByText("Pagamento dos produtos aprovado")).toBeNull();
  expect(
    JSON.parse(localStorage.getItem("drinkeros:cart:v1")!).items,
  ).toHaveLength(2);
});

function showCartControls(path:string){
 return render(<MemoryRouter initialEntries={[path]}><QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}><CartProvider><CartShortcut/><AddToCart type="course" slug="a"/></CartProvider></QueryClientProvider></MemoryRouter>);
}
it.each(['/','/app','/rand','/mixologia-avancada','/ebook/guia','/checkout/course/a','/loja'])('keeps the cart out of individual shopping routes: %s',async path=>{
 showCartControls(path);
 expect(screen.queryByRole('button')).toBeNull();
 expect(screen.queryByRole('link',{name:/Carrinho/})).toBeNull();
 expect(m.invoke).not.toHaveBeenCalled();
});
it.each(['/black80','/black80/','/produtos','/produtos/'])('allows the campaign to add products and open the cart: %s',async path=>{
 showCartControls(path);
 await screen.findByRole('button',{name:'No carrinho'});
 expect(screen.getByRole('link',{name:/Carrinho/})).toHaveAttribute('href','/carrinho');
});

it('preserves catalog provenance through login and quote requests',async()=>{
 showCartControls('/produtos');await screen.findByRole('button',{name:'No carrinho'});
 await waitFor(()=>expect(JSON.parse(localStorage.getItem('drinkeros:cart:v1')!).promotion).toBe('catalog20'));
 cleanup();show();await screen.findByText('Total dos produtos: R$ 30,00');
 expect(m.invoke.mock.calls.some(([,o])=>o.body?.action==='quote'&&o.body.promotion==='catalog20')).toBe(true);
 expect(screen.getByRole('link',{name:'Continuar comprando →'})).toHaveAttribute('href','/produtos');
});
