import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AddToCart } from "./Cart";
import type { CartSelection } from "../../../supabase/functions/_shared/cart";
const sections: [CartSelection["type"], string, string][] = [
  ["course", "courses", "Cursos"],
  ["combo", "combos", "Pacotes"],
  ["ebook", "ebooks", "E-books"],
];
export default function CartShop() {
  const query = useQuery({
    queryKey: ["cart-shop"],
    queryFn: async () => {
      const results = await Promise.all(
        sections.map(async ([type, table, title]) => {
          let q = supabase
            .from(table as "courses")
            .select("id,name,slug,cover_image_url,price")
            .eq("is_active", true)
            .gt("price", 0)
            .order("display_order");
          if (type !== "ebook") q = q.eq("is_available_for_sale", true);
          const r = await q;
          if (r.error) throw r.error;
          return { type, title, products: r.data };
        }),
      );
      return results;
    },
  });
  return (
    <main className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <Helmet>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex justify-between">
          <h1 className="text-3xl font-bold">Escolha seus próximos produtos</h1>
          <Link to="/carrinho">Ver carrinho →</Link>
        </header>
        <p>
          Adicione vários produtos e confira os preços da sua conta no carrinho.
        </p>
        {query.isLoading && <p>Carregando produtos…</p>}
        {query.error && (
          <p>Não foi possível carregar a loja. Tente novamente.</p>
        )}
        {query.data?.map((section) => (
          <section key={section.type}>
            <h2 className="text-2xl font-bold mb-4">{section.title}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {section.products.map((p) => (
                <article
                  key={p.id}
                  className="rounded-xl overflow-hidden border bg-card"
                >
                  <img
                    src={p.cover_image_url || "/placeholder.svg"}
                    alt={p.name}
                    className="w-full aspect-video object-contain"
                  />
                  <div className="p-4 space-y-3">
                    <h3 className="font-semibold text-lg">{p.name}</h3>
                    <AddToCart type={section.type} slug={p.slug} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        <section className="border rounded-xl p-5">
          <h2 className="text-xl font-semibold">Clube dos Drinkeros</h2>
          <p>
            Inclua a assinatura mensal de R$7 no resumo do carrinho. A
            autorização e a cobrança são separadas dos produtos.
          </p>
          <Link to="/carrinho">Escolher assinatura →</Link>
        </section>
      </div>
    </main>
  );
}
