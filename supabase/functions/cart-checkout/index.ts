import { saveMetaTrackingContext } from '../_shared/metaTrackingContext.ts';
import { CATALOG20_PERCENT, CATALOG_CLUB_ANNUAL_BASE, catalog20Price } from "../_shared/catalog20.ts";
import { cartRecovery } from "../_shared/cart.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { quoteCart } from "../_shared/cartQuote.ts";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers });
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const setting = await db
      .from("cart_settings")
      .select("enabled,catalog20_enabled")
      .eq("singleton", true)
      .single();
    const enabled = !setting.error && setting.data?.enabled === true;
    if (req.method === "GET") return json({ enabled, version: 2, meta_purchase_attribution_version:1, catalog20:{ready:!setting.error,enabled:enabled&&setting.data?.catalog20_enabled===true,percent:CATALOG20_PERCENT,club_annual_base:CATALOG_CLUB_ANNUAL_BASE,club_annual_price:catalog20Price('club','clube-anual',CATALOG_CLUB_ANNUAL_BASE,CATALOG_CLUB_ANNUAL_BASE,enabled&&setting.data?.catalog20_enabled===true)} });
    if (!enabled)
      return json({ error: "O carrinho ainda não está disponível." }, 503);
    const token = (req.headers.get("authorization") || "").replace(
      /^Bearer /i,
      "",
    );
    const auth = await db.auth.getUser(token);
    if (auth.error || !auth.data.user)
      return json({ error: "Entre na sua conta para continuar." }, 401);
    const user = auth.data.user;
    const body = await req.json();
    if (body.action === "status") {
      const { data, error } = await db
        .from("cart_orders")
        .select(
          "id,status,total_cents,refund_cents,items,approved_at,expires_at,preference_url,preference_status",
        )
        .eq("id", body.order_id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (error || !data) throw Error("Pedido não encontrado.");
      const { preference_url, preference_status, ...publicOrder } = data;
      if (data.status === "approved" || preference_status !== "ready")
        return json(publicOrder);
      // A cancellation redirect is not proof of failure. Query actual attempts
      // before allowing the same preference to reopen or an expired cart to retry.
      const search = await fetch(
        `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent("cart:" + data.id)}&limit=100`,
        {
          headers: {
            Authorization: `Bearer ${Deno.env.get("MERCADOPAGO_ACCESS_TOKEN")}`,
          },
        },
      );
      if (!search.ok) throw Error("Não foi possível conferir o pagamento.");
      const attempts = await search.json();
      if (
        !Array.isArray(attempts.results) ||
        !Number.isFinite(Number(attempts.paging?.total)) ||
        Number(attempts.paging.total) > 100
      )
        throw Error("Não foi possível conferir todas as tentativas.");
      const recovery = cartRecovery(
        data.expires_at,
        attempts.results.map((p: any) => String(p.status)),
      );
      return json({
        ...publicOrder,
        ...recovery,
        ...(recovery.can_resume ? { preference_url } : {}),
      });
    }
    if (!["quote", "pay"].includes(body.action)) throw Error("Ação inválida.");
    const quote = await quoteCart(db, user.id, body.items, body.promotion);
    if (body.action === "quote") return json(quote);
    if (body.quote_id !== quote.quote_id)
      return json(
        {
          error: "Os preços mudaram. Confira o novo total antes de pagar.",
          quote,
        },
        409,
      );
    if (!/^[a-f0-9-]{36}$/i.test(body.request_id || ""))
      throw Error("Solicitação inválida.");
    const created = await db.rpc("create_cart_order", {
      _user_id: user.id,
      _request_id: body.request_id,
      _quote_id: quote.quote_id,
      _items: quote.items,
    });
    if (created.error) throw created.error;
    const id = created.data;
    const result = await db
      .from("cart_orders")
      .select("*")
      .eq("id", id)
      .single();
    if (result.error) throw result.error;
    const order = result.data;
    if (order.status === "approved") return json({ order_id: id, paid: true });
    if (Date.parse(order.expires_at) <= Date.now() || order.preference_url)
      return json({ order_id: id, review: true });
    // Only one caller can create a preference. An ambiguous timeout is never
    // retried as a second payable preference; support can reconcile the order.
    const lock = await db
      .from("cart_orders")
      .update({ preference_status: "creating" })
      .eq("id", id)
      .eq("preference_status", "new")
      .select("id");
    if (lock.error) throw lock.error;
    if (!lock.data?.length) return json({order_id:id,review:true});
    await saveMetaTrackingContext(db, `cart:${id}`, body.meta_tracking, req);
    const base = "https://drinkeros.com/carrinho";
    const response = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Deno.env.get("MERCADOPAGO_ACCESS_TOKEN")}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": id,
        },
        body: JSON.stringify({
          items: quote.items.map((l) => ({
            id: l.id,
            title: l.name,
            quantity: 1,
            currency_id: "BRL",
            unit_price: l.amount_cents / 100,
          })),
          payer: { email: user.email },
          external_reference: `cart:${id}`,
          metadata: {
            app: "drinkeros",
            product_type: "cart",
            cart_order_id: id,
          },
          notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mercadopago-webhook`,
          back_urls: {
            success: `${base}?pedido=${id}`,
            pending: `${base}?pedido=${id}`,
            failure: `${base}?pedido=${id}`,
          },
          auto_return: "approved",
          payment_methods: {
            installments: 12,
            excluded_payment_types: [
              { id: "ticket" },
              { id: "atm" },
              { id: "account_money" },
            ],
          },
          statement_descriptor: "DRINKEROS",
          expires: true,
          expiration_date_to: order.expires_at,
        }),
      },
    );
    const preference = await response.json();
    if (!response.ok || !preference.init_point)
      throw Error(
        "Não foi possível preparar o pagamento. Nenhuma nova cobrança foi solicitada pelo site.",
      );
    const url = new URL(preference.init_point);
    if (
      url.protocol !== "https:" ||
      !/(^|\.)mercadopago\.com(\.br)?$/.test(url.hostname)
    )
      throw Error("Endereço de pagamento inválido.");
    const saved = await db
      .from("cart_orders")
      .update({ preference_url: url.href, preference_status: "ready" })
      .eq("id", id);
    if (saved.error) throw saved.error;
    return json({ order_id: id, url: url.href });
  } catch (error) {
    console.error(
      "[cart-checkout]",
      error instanceof Error ? error.message : "unknown",
    );
    const message =
      error instanceof Error &&
      /^(Escolha|Produto|Há produtos|Confira os preços|Valor do carrinho|Este pedido|Seu pagamento|Não foi possível preparar|Preço indisponível)/.test(
        error.message,
      )
        ? error.message
        : "Não foi possível continuar. Confira o carrinho e tente novamente.";
    return json({ error: message }, 400);
  }
});
