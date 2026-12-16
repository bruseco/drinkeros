import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  Heart,
  ListChecks,
  Play,
  ShoppingBag,
  ShoppingCart,
  Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AddToCart, useCart } from "@/components/cart/Cart";
import { black80CourseDetails } from "@/lib/black80CourseDetails";
import { formatBRL } from "@/lib/vipDiscount";
import {
  catalog20Eligible,
  catalog20Price,
} from "../../supabase/functions/_shared/catalog20";
import type { CartType } from "../../supabase/functions/_shared/cart";
import drinks from "@/assets/1000-drinks.jpg";
import packCover from "@/assets/quiz-pack-6-ebooks.jpg";
import logo from "@/assets/logotipo-drinkeros.png";
import placeholder from "@/assets/default-cover.png";
type Product = {
  id: string;
  type: CartType;
  name: string;
  slug: string;
  price: number;
  cover_image_url: string | null;
  description: string | null;
};
const tables = {
  courses: "course",
  ebooks: "ebook",
  combos: "combo",
  packages: "package",
} as const;
const courseOrder = [
  "drinkeros-xperience",
  "mixologia-avancada",
  "producao-de-ingredientes-artesanais",
  "bar-p-eventos",
];
function courseTitle(p: Product) {
  return p.type !== "course"
    ? p.name
    : p.slug === "bebida-decifrada"
      ? `Minissérie ${p.name}`
      : p.slug === "workshop-alem-dos-classicos"
        ? p.name
        : `Curso ${p.name}`;
}
export default function ProductsCatalog() {
  const cart = useCart();
  const query = useQuery({
    queryKey: ["products-catalog"],
    queryFn: async () => {
      const groups = await Promise.all(
        Object.entries(tables).map(async ([table, type]) => {
          let q = (supabase.from as any)(table)
            .select("id,name,slug,price,cover_image_url,description")
            .eq("is_active", true)
            .gt("price", 0);
          if (type !== "ebook")
            q = q.eq("is_available_for_sale", true).eq("is_free", false);
          const r = await q;
          if (r.error) throw r.error;
          return (r.data || []).map((p: any) => ({
            ...p,
            type,
            price: Number(p.price),
            cover_image_url:
              p.cover_image_url ||
              (p.slug === "pacote-6-e-books" ? packCover : null),
          })) as Product[];
        }),
      );
      return groups.flat();
    },
  });
  const products = query.data || [];
  const groups = [
    {
      title: "Cursos",
      copy: "Do primeiro drink às técnicas profissionais. Encontre o próximo passo para você.",
      items: products
        .filter((p) => p.type === "course")
        .sort((a, b) => {
          const rank = (s: string) =>
            courseOrder.includes(s)
              ? courseOrder.indexOf(s)
              : courseOrder.length;
          return rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name);
        }),
    },
    {
      title: "E-books",
      copy: "Receitas e ideias para consultar, experimentar e servir.",
      items: products
        .filter((p) => p.type === "ebook" || p.slug === "pacote-6-e-books")
        .sort((a, b) => {
          const rank = (s: string) =>
            s === "drinks-tematicos" ? 0 : s === "pacote-6-e-books" ? 1 : 2;
          return rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name);
        }),
    },
    {
      title: "Pacotes",
      copy: "Reúna seus próximos aprendizados em uma seleção completa.",
      items: products.filter(
        (p) =>
          !["course", "ebook"].includes(p.type) &&
          p.slug !== "pacote-6-e-books",
      ),
    },
  ];
  const count = cart.state.items.length + Number(cart.state.club);
  return (
    <main className="min-h-screen bg-[#0b090d] text-white pb-28">
      <Helmet>
        <title>Produtos Drinkeros | Cursos, e-books e pacotes</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-8">
        <Link to="/app" aria-label="Drinkeros — voltar à plataforma">
          <img src={logo} alt="Drinkeros" className="h-9 w-auto" />
        </Link>
        <Link
          to="/carrinho"
          className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-semibold"
        >
          <ShoppingCart size={18} />
          Meu carrinho{" "}
          <span className="rounded-full bg-pink-600 px-2 py-0.5">{count}</span>
        </Link>
      </header>
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <section className="relative overflow-hidden rounded-3xl border border-pink-400/30 bg-gradient-to-br from-[#3b0823] via-[#9d174d] to-[#210e35] shadow-2xl shadow-pink-950/30">
          <div className="grid gap-6 p-6 sm:p-10 md:grid-cols-[1.4fr_0.6fr] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-pink-100">
                Drinkeros · Todos os produtos
              </p>
              <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Seu próximo drink
                <br />
                <span className="text-yellow-300">começa aqui.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-pink-50/90 sm:text-lg">
                Escolha cursos, e-books e pacotes. Adicione seus favoritos ao
                carrinho e pague os produtos juntos.
              </p>
              <a
                href="#cursos"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-pink-900"
              >
                Explorar produtos <ArrowRight size={18} />
              </a>
            </div>
            {cart.catalogPromotion ? (
              <div className="rounded-3xl border border-white/25 bg-black/20 p-6 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-pink-100">
                  Desconto promocional
                </p>
                <p className="mt-2 font-black leading-none text-yellow-300">
                  <span className="text-8xl sm:text-9xl">20</span>
                  <span className="text-4xl">%</span>
                </p>
                <p className="mt-2 text-2xl font-black">OFF</p>
                <p className="mt-3 text-sm text-pink-100">
                  Nos produtos participantes.
                  <br />
                  Aproveite!
                </p>
              </div>
            ) : (
              <div className="rounded-3xl border border-white/20 bg-black/15 p-6">
                <ShoppingBag size={40} className="text-yellow-300" />
                <p className="mt-4 text-2xl font-bold">
                  Escolha. Adicione.
                  <br />
                  Aproveite.
                </p>
                <p className="mt-3 text-sm text-pink-100">
                  Cursos, receitas e novas possibilidades em um só lugar.
                </p>
              </div>
            )}
          </div>
          <img
            src={drinks}
            alt="Uma seleção de drinks do Clube dos Drinkeros"
            className="h-20 w-full object-cover sm:h-28"
          />
        </section>
        {cart.catalogPromotion && (
          <p className="mt-4 text-center text-xs text-white/55">
            Desconto aplicado automaticamente no carrinho aos produtos
            participantes. Não cumulativo.
          </p>
        )}
        {!cart.catalogReady && (
          <p className="mt-4 text-center text-sm text-white/60">
            Os preços promocionais aparecem assim que a oferta for confirmada.
            Confira o total antes de pagar.
          </p>
        )}
        <section
          className="mt-9 overflow-hidden rounded-3xl border border-purple-400/40 bg-gradient-to-br from-purple-950 via-purple-900 to-fuchsia-950"
          aria-labelledby="catalog-club"
        >
          <div className="grid items-center gap-6 p-5 sm:p-7 lg:grid-cols-[1.15fr_1.1fr_0.85fr]">
            <div>
              <img
                src="/club-landing/logo.png"
                alt="Clube dos Drinkeros"
                className="mb-4 w-44"
              />
              <h2 id="catalog-club" className="text-2xl font-black">
                Mais de <span className="text-yellow-300">1.000 receitas</span>{" "}
                no seu aplicativo.
              </h2>
              <p className="mt-3 text-sm text-purple-100">
                Drinks para cada ocasião, com o preparo em vídeo.
              </p>
            </div>
            <ul className="space-y-2 text-sm text-purple-50">
              {[
                [Play, "Mais de 1.000 receitas em vídeo"],
                [Check, "Mais de 40 xaropes artesanais"],
                [ListChecks, "Organizador de festas e lista de compras"],
                [Heart, "Suas receitas favoritas"],
                [Users, "Comunidade de receitas"],
              ].map(([Icon, label]) => {
                const Feature = Icon as typeof Play;
                return (
                  <li key={String(label)} className="flex gap-2">
                    <Feature size={17} className="shrink-0 text-yellow-300" />
                    {String(label)}
                  </li>
                );
              })}
            </ul>
            <div className="rounded-2xl border border-white/15 bg-black/20 p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-purple-200">
                Plano anual
              </p>
              {cart.annualPrice < cart.annualBase && (
                <del className="mt-2 block text-purple-300">
                  {formatBRL(cart.annualBase)}
                </del>
              )}
              <p className="mt-1">
                <strong className="text-3xl font-black">
                  {formatBRL(cart.annualPrice)}
                </strong>
                <span className="text-sm text-purple-200"> / ano</span>
              </p>
              <p className="mt-2 text-xs text-purple-100">
                12 meses de acesso. No cartão, assinatura anual com renovação
                pelo valor contratado.
              </p>
              <Link
                to="/checkout/club/clube-anual?promo=catalog20"
                className="mt-4 flex justify-center items-center gap-2 rounded-xl bg-yellow-300 px-3 py-3 text-center text-sm font-bold text-purple-950"
              >
                Quero entrar para o Clube <ArrowRight size={17} />
              </Link>
              <Link
                to="/checkout/club/clube-mensal-b"
                className="mt-3 block text-center text-xs text-purple-100 underline"
              >
                Ou plano mensal por R$7/mês
              </Link>
            </div>
          </div>
        </section>
        {query.isLoading && (
          <p className="py-10 text-center">Carregando produtos…</p>
        )}
        {query.error && (
          <div
            role="alert"
            className="mt-8 rounded-xl border border-red-400/30 p-5"
          >
            <p>Não foi possível carregar os produtos.</p>
            <button
              onClick={() => void query.refetch()}
              className="mt-2 underline"
            >
              Tentar novamente
            </button>
          </div>
        )}
        {!query.isLoading && !query.error && !products.length && (
          <p className="py-10 text-center">
            Nenhum produto disponível no momento.
          </p>
        )}
        {groups
          .filter((g) => g.items.length)
          .map((group) => (
            <section
              id={group.title === "Cursos" ? "cursos" : undefined}
              key={group.title}
              className="mt-14 scroll-mt-8 border-t border-white/10 pt-8"
              aria-label={group.title}
            >
              <h2 className="text-3xl font-black tracking-tight sm:text-5xl">
                {group.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                {group.copy}
              </p>
              <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((p) => {
                  const price = catalog20Price(
                      p.type,
                      p.slug,
                      p.price,
                      p.price,
                      cart.catalogPromotion,
                    ),
                    discounted = price < p.price;
                  const details =
                    p.type === "course"
                      ? black80CourseDetails[p.slug]
                      : undefined;
                  return (
                    <article
                      key={p.type + p.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151217]"
                    >
                      <div className="relative overflow-hidden bg-black/30">
                        <img
                          src={p.cover_image_url || placeholder}
                          alt={p.name}
                          loading="lazy"
                          className={
                            p.type === "course"
                              ? "block aspect-[1.5] w-full object-contain object-center"
                              : "h-64 w-full object-contain object-center py-2"
                          }
                        />
                        {discounted && (
                          <span className="absolute right-3 top-3 rounded-full bg-pink-600 px-3 py-1 text-xs font-black text-white">
                            20% OFF
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-xl font-bold leading-snug">
                          {courseTitle(p)}
                        </h3>
                        <p className="mt-3 text-sm leading-relaxed text-white/60">
                          {details?.description ||
                            (p.description || "")
                              .replace(/<[^>]+>/g, " ")
                              .trim()}
                        </p>
                        <div className="mt-auto pt-5">
                          {discounted && (
                            <del className="mr-2 text-sm text-white/40">
                              {formatBRL(p.price)}
                            </del>
                          )}
                          <strong
                            className={
                              discounted
                                ? "text-2xl font-black text-pink-400"
                                : "text-2xl font-black text-white"
                            }
                          >
                            {formatBRL(price)}
                          </strong>
                          <div className="mt-4 [&>button]:min-h-12 [&>button]:w-full [&>button]:border-pink-500/40 [&>button]:bg-pink-600 [&>button]:text-white [&>button]:hover:bg-pink-500">
                            <AddToCart type={p.type} slug={p.slug} />
                          </div>
                          {details?.path && (
                            <Link
                              to={details.path}
                              className="mt-3 block rounded-xl border border-white/15 px-3 py-3 text-center text-sm text-white/80 hover:bg-white/5"
                            >
                              Ver mais detalhes
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs leading-relaxed text-white/40">
          Produtos digitais para aprender, criar e servir melhores drinks.
          <br />
          As assinaturas do Clube são autorizadas e cobradas separadamente dos
          produtos do carrinho.
        </footer>
      </div>
    </main>
  );
}
