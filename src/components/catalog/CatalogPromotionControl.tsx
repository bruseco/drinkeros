import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
export default function CatalogPromotionControl() {
  const { isSuperAdmin } = useAuth();
  const cache = useQueryClient();
  const read = useQuery({
    queryKey: ["admin-catalog20"],
    enabled: isSuperAdmin,
    queryFn: async () => {
      const r = await (supabase.rpc as any)("admin_catalog20_settings");
      if (r.error) throw r.error;
      return r.data?.[0]?.enabled === true;
    },
  });
  const change = useMutation({
    mutationFn: async (enabled: boolean) => {
      const r = await (supabase.rpc as any)("admin_catalog20_settings", {
        p_enabled: enabled,
      });
      if (r.error) throw r.error;
      return r.data?.[0]?.enabled === true;
    },
    onSuccess: (enabled) => {
      cache.setQueryData(["admin-catalog20"], enabled);
      void cache.invalidateQueries({ queryKey: ["cart-enabled"] });
      toast.success(
        enabled
          ? "Promoção de 20% ativada"
          : "Promoção desativada. A página continua com os preços normais.",
      );
    },
    onError: () =>
      toast.error("Não foi possível alterar a promoção. Tente novamente."),
  });
  if (!isSuperAdmin) return null;
  return (
    <section className="rounded-xl border border-pink-500/30 bg-pink-500/5 p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-bold text-lg">Promoção da página Produtos · 20%</h2>
        <p className="text-sm text-muted-foreground">
          {read.isLoading
            ? "Conferindo promoção…"
            : read.error
              ? "Controle ainda indisponível."
              : read.data
                ? "Ativa até você desativar."
                : "Desativada: preços normais no catálogo."}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Compras já iniciadas mantêm o valor confirmado.
        </p>
        <Link to="/produtos" className="text-sm underline">
          Abrir página de produtos
        </Link>
      </div>
      <Button
        disabled={read.isLoading || !!read.error || change.isPending}
        variant={read.data ? "outline" : "default"}
        onClick={() => change.mutate(!read.data)}
      >
        {change.isPending
          ? "Salvando…"
          : read.data
            ? "Desativar promoção"
            : "Ativar 20% de desconto"}
      </Button>
    </section>
  );
}
