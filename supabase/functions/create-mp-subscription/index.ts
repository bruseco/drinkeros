import { saveMetaTrackingContext } from '../_shared/metaTrackingContext.ts';
import {recordClubAbAttribution} from '../_shared/clubAbAttribution.ts';
// Cria assinatura recorrente (preapproval) do Clube no Mercado Pago
// usando o token do cartão gerado pelo Brick — checkout transparente, sem redirect.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { publicClubPrice, PublicClubPriceChanged } from '../_shared/publicClubPrice.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MP_API = "https://api.mercadopago.com";

const PLANS: Record<string, { amount: number; frequency: number; reason: string }> = {
  "clube-anual": { amount: 97, frequency: 12, reason: "Clube dos Drinkeros · Anual" },
  clube:         { amount: 9.9, frequency: 1,  reason: "Clube dos Drinkeros · Mensal" },
};

async function invokeWebhookFallback(preapprovalId: unknown) {
  if (!preapprovalId) return;
  try {
    const resp = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/mercadopago-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-mp-sync": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      },
      body: JSON.stringify({ type: "preapproval", data: { id: String(preapprovalId) }, source: "create-mp-subscription-fallback" }),
    });
    if (!resp.ok) console.warn("[create-mp-subscription] webhook fallback non-2xx", resp.status);
  } catch (e) {
    console.warn("[create-mp-subscription] webhook fallback failed", (e as Error).message);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method === 'GET') return new Response(JSON.stringify({public_club_offer_version:2,club_ab_attribution_version:1,meta_purchase_attribution_version:1}),{headers:{...corsHeaders,'Content-Type':'application/json'}});

  try {
    const mpToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!mpToken) throw new Error("MERCADOPAGO_ACCESS_TOKEN not configured");

    const body = await req.json().catch(() => ({}));
    const slug = (body?.slug as string) || "clube-anual";
    const plan = PLANS[slug] || PLANS["clube-anual"];
    const cardTokenId = body?.card_token_id as string | undefined;
    if (!cardTokenId) throw new Error("Token do cartão ausente");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Faça login para assinar");
    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: userData } = await supabaseAuth.auth.getUser(authHeader.replace("Bearer ", ""));
    const user = userData.user;
    if (!user?.email) throw new Error("Usuário sem email");

    // Desconto Jovem Bartender (≤24 anos): R$27 no clube-anual.
    let amount = plan.amount;
    let reason = plan.reason;
    if (slug === "clube-anual") {
      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        { auth: { persistSession: false } },
      );
      const publicAmount = await publicClubPrice(admin,user.id,body.expected_amount,!!body.public_offer_token);
      if(publicAmount !== null) amount=publicAmount;
      const { data: prof } = await admin
        .from("profiles")
        .select("birth_date")
        .eq("user_id", user.id)
        .maybeSingle();
      const bd = (prof as any)?.birth_date as string | null;
      if (bd) {
        const d = new Date(bd);
        if (!isNaN(d.getTime())) {
          const now = new Date();
          let age = now.getFullYear() - d.getFullYear();
          const m = now.getMonth() - d.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
          if (age >= 14 && age <= 24 && publicAmount === null) {
            amount = 47;
            reason = `${plan.reason} · Jovem Bartender`;
          }
        }
      }
    }

    const payerEmail = (body?.payer_email as string | undefined) || user.email;

    // Anti-duplicidade: se já existe assinatura autorizada/pendente para este e-mail,
    // não cria outra (evita cobranças repetidas por cliques múltiplos).
    try {
      const searchUrl = `${MP_API}/preapproval/search?payer_email=${encodeURIComponent(payerEmail)}&limit=20`;
      const searchResp = await fetch(searchUrl, {
        headers: { "Authorization": `Bearer ${mpToken}` },
      });
      if (searchResp.ok) {
        const searchJson = await searchResp.json();
        const results: any[] = searchJson?.results || [];
        const active = results.find(
          (r) => r?.status === "authorized" || r?.status === "pending",
        );
        if (active) {
          console.log("[create-mp-subscription] assinatura já existente:", active.id, active.status);
          if (active.status === "authorized") await invokeWebhookFallback(active.id);
          return new Response(
            JSON.stringify({
              error: "Você já possui uma assinatura do Clube ativa neste e-mail. Não cobramos novamente.",
              code: "subscription_exists",
              existing_id: active.id,
              existing_status: active.status,
            }),
            { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      }
    } catch (e) {
      console.warn("[create-mp-subscription] falha ao checar duplicidade", (e as Error).message);
    }

    // Idempotência estável por usuário+plano+dia: cliques repetidos não geram nova cobrança.
    const dayKey = new Date().toISOString().slice(0, 10);
    const externalRef = `club:${user.id}:${slug}:${dayKey}`;


    const preapprovalBody: Record<string, unknown> = {
      reason,
      external_reference: externalRef,
      payer_email: payerEmail,
      card_token_id: cardTokenId,
      auto_recurring: {
        frequency: plan.frequency,
        frequency_type: "months",
        transaction_amount: amount,
        currency_id: "BRL",
      },
      back_url: "https://drinkeros.com/clube?clube=success",
      status: "authorized",
    };

    if(slug==='clube-anual') {
      const priceAdmin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
      await publicClubPrice(priceAdmin,user.id,amount,!!body.public_offer_token);
    }
    if (body.meta_tracking) {
      const trackingAdmin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {auth:{persistSession:false}});
      await saveMetaTrackingContext(trackingAdmin, externalRef, body.meta_tracking, req);
    }
    const resp = await fetch(`${MP_API}/preapproval`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${mpToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": externalRef,
      },
      body: JSON.stringify(preapprovalBody),
    });

    const data = await resp.json();
    if (!resp.ok) {
      console.error("[create-mp-subscription] MP error:", data);
      throw new Error(data?.message || "Falha ao criar assinatura");
    }

    if(slug==='clube-anual'&&body.club_ab_variant){
      const attributionAdmin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
      await recordClubAbAttribution(attributionAdmin,body.club_ab_variant,{preapproval_id:String(data.id)});
    }
    console.log("[create-mp-subscription] created:", { id: data.id, status: data.status });

    // Rede de segurança para assinaturas aprovadas no ato: se a notificação do MP falhar,
    // o webhook interno ainda registra a venda/liberação de forma idempotente.
    if (data?.status === "authorized") {
      await invokeWebhookFallback(data.id);
    }

    return new Response(
      JSON.stringify({
        id: data.id,
        status: data.status, // "authorized" quando aprovado, "pending" caso contrário
        status_detail: data?.status_detail,
        next_payment_date: data?.next_payment_date,
        amount,
        currency: "BRL",
        product_name: reason,
        product_id: slug,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    if (err instanceof PublicClubPriceChanged) return new Response(JSON.stringify({error:err.message,code:'public_club_price_changed',amount:err.amount}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    console.error("[create-mp-subscription]", err);
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
