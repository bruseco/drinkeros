import { CATALOG20, catalog20Price, loadCatalog20 } from "./catalog20.ts";
import { black80Price, loadBlack80 } from "./black80.ts";
import { parseCart, cartTotal, type CartLine } from "./cart.ts";
const tables = {
  course: "courses",
  ebook: "ebooks",
  combo: "combos",
  package: "packages",
};
async function read(query: any) {
  const r = await query;
  if (r.error) throw r.error;
  return r.data;
}
export async function quoteCart(
  db: any,
  userId: string,
  selection: unknown,
  promotion?: unknown,
) {
  const picks = parseCart(selection);
  if (promotion !== undefined && promotion !== CATALOG20)
    throw Error("Promoção inválida.");
  const catalogActive =
    promotion === CATALOG20 ? await loadCatalog20(db) : false;
  const plan = await read(db.rpc("get_user_plan_v2", { _user_id: userId }));
  const vip = ["socio", "vitalicio"].includes(plan);
  const intro = vip
    ? await read(
        db
          .from("user_plans")
          .select("discount_intro_started_at")
          .eq("user_id", userId)
          .maybeSingle(),
      )
    : null;
  const percent = vip
    ? !intro?.discount_intro_started_at ||
      Date.now() - Date.parse(intro.discount_intro_started_at) <= 7 * 86400000
      ? 80
      : 50
    : 0;
  const campaign = await loadBlack80(db);
  const courses = await read(db.from("courses").select("id,name,slug,price"));
  const target = new Set(
    courses
      .filter((c: any) =>
        ["mixologia-avancada", "drinkdelivery-engarrafados"].includes(c.slug),
      )
      .map((c: any) => c.id),
  );
  // The same product slugs used by the existing Tom closing; never infer by name.
  const lines: CartLine[] = [];
  for (const pick of picks) {
    const product = await read(
      db
        .from(tables[pick.type])
        .select("*")
        .eq("slug", pick.slug)
        .maybeSingle(),
    );
    if (
      !product ||
      product.is_active !== true ||
      product.is_available_for_sale === false ||
      product.is_free === true ||
      !(Number(product.price) > 0)
    )
      throw Error("Produto não disponível para venda.");
    const base = Number(product.price);
    const normal = percent
      ? pick.slug === "classicos-destilados"
        ? Math.min(197, base)
        : Math.round(base * (1 - percent / 100) * 100) / 100
      : base;
    const amount = Math.round(
      catalog20Price(
        pick.type,
        pick.slug,
        base,
        black80Price(pick.type, pick.slug, base, normal, campaign),
        catalogActive,
      ) * 100,
    );
    let numerator = pick.type === "course" && target.has(product.id) ? 1 : 0,
      denominator = 1;
    if (pick.type === "combo") {
      const links = await read(
        db.from("combo_courses").select("course_id").eq("combo_id", product.id),
      );
      const ebookLinks = await read(
        db.from("combo_ebooks").select("ebook_id").eq("combo_id", product.id),
      );
      if (links.some((l: any) => target.has(l.course_id))) {
        const ebooks = ebookLinks.length
          ? await read(
              db
                .from("ebooks")
                .select("id,price")
                .in(
                  "id",
                  ebookLinks.map((l: any) => l.ebook_id),
                ),
            )
          : [];
        const weights = [
          ...links.map((l: any) =>
            courses.find((c: any) => c.id === l.course_id),
          ),
          ...ebooks,
        ];
        if (weights.some((p: any) => !p || !(Number(p.price) > 0)))
          throw Error("Confira os preços para o rateio deste pacote.");
        denominator = weights.reduce(
          (n: number, p: any) => n + Math.round(Number(p.price) * 100),
          0,
        );
        numerator = weights
          .filter((p: any) => target.has(p.id))
          .reduce(
            (n: number, p: any) => n + Math.round(Number(p.price) * 100),
            0,
          );
      }
    }
    lines.push({
      ...pick,
      id: product.id,
      name: product.name,
      cover_image_url: product.cover_image_url,
      amount_cents: amount,
      tom_numerator: numerator,
      tom_denominator: denominator,
      rand: pick.type === "combo" && pick.slug === "rand",
    });
  }
  // Reject overlap instead of selling a course and its containing combo twice.
  const included = new Set<string>();
  for (const line of lines) {
    let keys = [`${line.type}:${line.id}`];
    if (line.type === "combo") {
      const cs = await read(
        db.from("combo_courses").select("course_id").eq("combo_id", line.id),
      );
      const es = await read(
        db.from("combo_ebooks").select("ebook_id").eq("combo_id", line.id),
      );
      keys.push(
        ...cs.map((c: any) => `course:${c.course_id}`),
        ...es.map((e: any) => `ebook:${e.ebook_id}`),
      );
    }
    const courseIds = keys
      .filter((k) => k.startsWith("course:"))
      .map((k) => k.slice(7));
    if (courseIds.length) {
      const modules = await read(
        db
          .from("course_packages")
          .select("package_id")
          .in("course_id", courseIds),
      );
      keys.push(
        ...new Set<string>(modules.map((m: any) => `package:${m.package_id}`)),
      );
    }
    for (const key of keys) {
      if (included.has(key))
        throw Error(
          "Há produtos repetidos entre os pacotes escolhidos. Remova a duplicidade antes de pagar.",
        );
      included.add(key);
    }
  }
  const total_cents = cartTotal(lines);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(lines)),
  );
  return {
    items: lines,
    total_cents,
    quote_id: Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join(""),
  };
}
