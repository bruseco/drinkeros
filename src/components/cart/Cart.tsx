import { metaCheckoutTracking } from '@/lib/metaAttribution';
import { Helmet } from "react-helmet-async";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  parseCart,
  type CartSelection,
  type CartLine,
} from "../../../supabase/functions/_shared/cart";
const KEY = "drinkeros:cart:v1";
type State = { items: CartSelection[]; club: boolean; promotion?: "catalog20" };
function restore(): State {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return {
      items: v.items?.length ? parseCart(v.items) : [],
      club: v.club === true,
      ...(v.promotion==="catalog20"?{promotion:"catalog20" as const}:{}),
    };
  } catch {
    return { items: [], club: false };
  }
}
const Context = createContext<{
  state: State;
  enabled: boolean;
  catalogReady:boolean;
  catalogPromotion:boolean;
  annualBase:number;
  annualPrice:number;
  add: (item: CartSelection) => void;
  remove: (item: CartSelection) => void;
  club: (value: boolean) => void;
  paid: (items: CartSelection[]) => void;
} | null>(null);
export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(restore);
  const location = useLocation();
  const demo =
    location.pathname === "/rand/obrigado" &&
    new URLSearchParams(location.search).get("demo") === "1";
  const capability = useQuery({
    queryKey: ["cart-enabled"],
    queryFn: async () => {
      const r = await supabase.functions.invoke("cart-checkout", {
        method: "GET",
      });
      if(r.error)throw r.error;
      return r.data;
    },
    staleTime: 10000,
    refetchInterval:30000,
    retry: false,
    enabled: !demo && /^\/(black80|produtos|carrinho)\/?$/.test(location.pathname),
  });
  useEffect(()=>{if(/^\/produtos\/?$/.test(location.pathname))setState(s=>s.promotion==="catalog20"?s:{...s,promotion:"catalog20"});},[location.pathname]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* Storage is optional; the in-memory cart still works. */
    }
  }, [state]);
  return (
    <Context.Provider
      value={{
        state,
        enabled: capability.data?.enabled === true,
        catalogReady:capability.data?.catalog20?.ready===true,
        catalogPromotion:capability.data?.catalog20?.enabled===true,
        annualBase:capability.data?.catalog20?.club_annual_base??197,
        annualPrice:capability.data?.catalog20?.club_annual_price??197,
        add: (item) =>
          setState((s) => {
            if (
              s.items.some((i) => i.type === item.type && i.slug === item.slug)
            )
              return s;
            try {
              return { ...s, items: parseCart([...s.items, item]) };
            } catch (e) {
              toast.error((e as Error).message);
              return s;
            }
          }),
        remove: (item) =>
          setState((s) => ({
            ...s,
            items: s.items.filter(
              (i) => i.type !== item.type || i.slug !== item.slug,
            ),
          })),
        club: (value) => setState((s) => ({ ...s, club: value })),
        paid: (items) =>
          setState((s) => ({
            ...s,
            items: s.items.filter(
              (i) => !items.some((p) => p.type === i.type && p.slug === i.slug),
            ),
          })),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useCart = () => useContext(Context)!;
export function AddToCart({
  type,
  slug,
}: {
  type: CartSelection["type"];
  slug: string;
}) {
  const cart = useCart();
  const location = useLocation();
  if (!cart.enabled || !/^\/(black80|produtos)\/?$/.test(location.pathname)) return null;
  const added = cart.state.items.some(
    (i) => i.type === type && i.slug === slug,
  );
  return (
    <Button
      type="button"
      variant="outline"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        cart.add({ type, slug });
        toast.success("Produto no carrinho");
      }}
    >
      <ShoppingCart className="mr-2 h-4 w-4" />
      {added ? "No carrinho" : "Adicionar ao carrinho"}
    </Button>
  );
}
export function CartShortcut() {
  const cart = useCart(),
    location = useLocation();
  if (!cart.enabled || !/^\/(black80|produtos)\/?$/.test(location.pathname)) return null;
  return (
    <Link
      to="/carrinho"
      className="fixed bottom-24 right-4 z-40 rounded-full bg-pink-600 px-4 py-3 text-white shadow-xl flex gap-2 items-center"
    >
      <ShoppingCart size={20} />
      Carrinho ({cart.state.items.length + Number(cart.state.club)})
    </Link>
  );
}
const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
async function request(body: Record<string, unknown>) {
  const r = await supabase.functions.invoke("cart-checkout", { body });
  let payload=r.data;
  if(r.error){try{payload=await (r.error as any).context.json();}catch{}}
  if (r.error || payload?.error)
    throw Error(payload?.error || "Não foi possível consultar o carrinho. Tente novamente.");
  return payload;
}
export default function CartPage() {
  const cart = useCart(),
    { user } = useAuth();
  const [params] = useSearchParams();
  const orderId = params.get("pedido");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const key = JSON.stringify([cart.state.items,cart.state.promotion]);
  const quote = useQuery<{
    items: CartLine[];
    total_cents: number;
    quote_id: string;
  }>({
    queryKey: ["cart-quote", user?.id, key],
    queryFn: () => request({ action: "quote", items: cart.state.items,...(cart.state.promotion?{promotion:cart.state.promotion}:{}) }),
    enabled: cart.enabled && !!user && cart.state.items.length > 0 && !orderId,
    retry: false,
  });
  const order = useQuery({
    queryKey: ["cart-order", user?.id, orderId],
    queryFn: () => request({ action: "status", order_id: orderId }),
    enabled: cart.enabled && !!user && !!orderId,
    refetchInterval: (query) =>
      query.state.data?.status === "approved" ? false : 4000,
    retry: false,
  });
  useEffect(() => {
    setRequestId(crypto.randomUUID());
    setError("");
  }, [key]);
  useEffect(() => {
    if (order.data?.status === "approved") cart.paid(order.data.items);
  }, [order.data?.status]);
  async function pay() {
    if (!quote.data) return;
    setBusy(true);
    setError("");
    try {
      const identity = JSON.stringify([user?.id, quote.data.quote_id]);
      let id = requestId;
      try {
        const saved = JSON.parse(
          localStorage.getItem("drinkeros:cart-request:v1") || "null",
        );
        if (saved?.identity === identity && typeof saved.id === "string")
          id = saved.id;
        else {
          id=crypto.randomUUID();
          localStorage.setItem(
            "drinkeros:cart-request:v1",
            JSON.stringify({ identity, id }),
          );
        }
      } catch {
        /* In-memory idempotency remains available. */
      }
      const r = await request({
        action: "pay",
        meta_tracking: metaCheckoutTracking(),
        items: cart.state.items,
        quote_id: quote.data.quote_id,
        ...(cart.state.promotion?{promotion:cart.state.promotion}:{}),
        request_id: id,
      });
      if (r.paid || r.review) window.location.assign(`/carrinho?pedido=${r.order_id}`);
      else window.location.assign(r.url);
    } catch (e) {
      setError((e as Error).message);
      void quote.refetch();
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-10">
      <Helmet>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex justify-between">
          <Link to="/app">← Voltar à plataforma</Link>
          <Link to={cart.state.promotion?"/produtos":"/black80"}>Continuar comprando →</Link>
        </div>
        <h1 className="text-3xl font-bold">Seu carrinho</h1>
        {!cart.enabled ? (
          <p>
            O carrinho está em preparação. As compras individuais continuam
            disponíveis.
          </p>
        ) : (
          <>
            {orderId ? (
              <section
                className="border rounded-xl p-6 space-y-4"
                aria-live="polite"
              >
                <h2 className="text-xl font-semibold">
                  {order.data?.refund_cents > 0
                    ? "Este pedido possui estorno"
                    : order.data?.status === "approved"
                      ? "Pagamento dos produtos aprovado"
                      : "Conferindo seu pagamento"}
                </h2>
                <p>
                  {order.data?.refund_cents > 0
                    ? "Entre em contato com o suporte para conferir os produtos e o valor estornado."
                    : order.data?.status === "approved"
                      ? "Os produtos pagos já estão disponíveis na sua conta."
                      : "A liberação acontece somente após a confirmação do Mercado Pago. Não faça outro pagamento enquanto conferimos este pedido."}
                </p>
                {order.error && (
                  <p role="alert">
                    Não foi possível consultar agora. Recarregue para conferir o
                    mesmo pedido.
                  </p>
                )}
                {order.data?.can_resume && (
                  <Button asChild>
                    <a href={order.data.preference_url}>
                      Continuar o mesmo pagamento
                    </a>
                  </Button>
                )}
                {order.data?.can_restart && (
                  <Button
                    onClick={() => {
                      try {
                        localStorage.removeItem("drinkeros:cart-request:v1");
                      } catch {}
                      window.location.assign("/carrinho");
                    }}
                  >
                    Atualizar preços e tentar novamente
                  </Button>
                )}
                <Link to="/app/cursos">Ir para meus produtos →</Link>
              </section>
            ) : (
              <>
                <section className="space-y-3">
                  <h2 className="text-xl font-semibold">Compra única</h2>
                  {!cart.state.items.length && (
                    <p>Adicione cursos, e-books e pacotes para pagar juntos.</p>
                  )}
                  {cart.state.items.map((i) => {
                    const line = quote.data?.items.find(
                      (l) => l.type === i.type && l.slug === i.slug,
                    );
                    return (
                      <div
                        key={`${i.type}:${i.slug}`}
                        className="flex items-center justify-between gap-3 border rounded-xl p-4"
                      >
                        <div>
                          <p className="font-medium">{line?.name || i.slug}</p>
                          {line && <p>{money(line.amount_cents)}</p>}
                        </div>
                        <Button
                          variant="ghost"
                          aria-label={`Remover ${line?.name || i.slug}`}
                          onClick={() => cart.remove(i)}
                        >
                          <Trash2 size={18} />
                        </Button>
                      </div>
                    );
                  })}
                  {quote.isLoading && <p>Conferindo preços…</p>}
                  {quote.error && <p role="alert">{quote.error.message}</p>}
                  {quote.data && (
                    <>
                      <p className="text-xl font-bold">
                        Total dos produtos: {money(quote.data.total_cents)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Pague tudo em uma compra. Parcelamento no cartão
                        conforme as opções e os juros apresentados pelo Mercado
                        Pago.
                      </p>
                      <Button disabled={busy || quote.isFetching} onClick={pay}>
                        {busy
                          ? "Preparando pagamento…"
                          : "Pagar produtos juntos"}
                      </Button>
                    </>
                  )}
                </section>
              </>
            )}
            <section className="border border-pink-500 rounded-xl p-5 space-y-3">
              <h2 className="text-xl font-semibold">
                Clube dos Drinkeros • mensal
              </h2>
              <p>
                R$7 por mês. Assinatura recorrente no cartão, cobrada
                separadamente da compra dos produtos.
              </p>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={cart.state.club}
                  onChange={(e) => cart.club(e.target.checked)}
                />
                Quero incluir a assinatura mensal
              </label>
              {cart.state.club && (
                <>
                  <p className="text-sm">
                    Você autoriza a assinatura em uma etapa separada. Se apenas
                    os produtos forem aprovados, o Clube ainda precisará ser
                    contratado.
                  </p>
                  <Button asChild variant="outline">
                    <Link to="/checkout/club/clube-mensal-b">
                      Autorizar Clube • R$7/mês
                    </Link>
                  </Button>
                </>
              )}
            </section>
            {!user && (
              <Button asChild>
                <Link to="/login?redirect=/carrinho">
                  Entrar para continuar
                </Link>
              </Button>
            )}
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
    </main>
  );
}
