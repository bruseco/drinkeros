/** Public catalog campaign. The browser selects a campaign, never its percentage. */
export const CATALOG20 = "catalog20";
export const CATALOG20_PERCENT = 20;
export const CATALOG_CLUB_ANNUAL_BASE = 197;
export function catalog20Eligible(type: string, slug: string): boolean {
  if (["rand", "classicos-destilados", "pacote-business"].includes(slug))
    return false;
  return (
    ["course", "ebook", "combo", "package"].includes(type) ||
    (type === "club" && slug === "clube-anual")
  );
}
export function catalog20Price(
  type: string,
  slug: string,
  base: number,
  current: number,
  enabled: boolean,
): number {
  if (
    !enabled ||
    !catalog20Eligible(type, slug) ||
    !Number.isFinite(base) ||
    base <= 0
  )
    return current;
  return Math.min(current, Math.round(base * 80) / 100);
}
export async function loadCatalog20(db: any): Promise<boolean> {
  const { data, error } = await db
    .from("cart_settings")
    .select("enabled,catalog20_enabled")
    .eq("singleton", true)
    .single();
  if (error)
    throw Error(
      "Não foi possível confirmar o desconto promocional. Atualize o carrinho.",
    );
  return data?.enabled === true && data?.catalog20_enabled === true;
}
