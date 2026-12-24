import { saveMetaTrackingContext } from '../_shared/metaTrackingContext.ts';
import {randTimedPaymentPrice,RandTimedPriceChanged} from '../_shared/randTimedOffer.ts';
import { randPaymentAttribution } from '../_shared/randOfferAttribution.ts';
import {loadBlack80, black80Price, black80Active} from '../_shared/black80.ts';
import {resolveQuizQuote,recordQuizPayment,QuizPriceChanged,quizPaymentHash} from '../_shared/quizOffer.ts';
import {recordClubAbAttribution} from '../_shared/clubAbAttribution.ts';
// Checkout transparente: cria pagamento direto via API do Mercado Pago (Cartão ou Pix)
// usando o token gerado pelo Payment Brick no frontend.
import { sendTemplateEmailWithLog } from "../_shared/send-email-helper.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { publicClubPrice, PublicClubPriceChanged } from '../_shared/publicClubPrice.ts';
import { OFFERS, normalizeEmail } from "../_shared/offerLeads.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MP_API = "https://api.mercadopago.com";
type ProductType = "course" | "ebook" | "combo" | "package" | "club";
const TABLE_MAP: Record<Exclude<ProductType, "club">, string> = {
  course: "courses",
  ebook: "ebooks",
  combo: "combos",
  package: "packages",
};

async function invokeWebhookFallback(paymentId: unknown) {
  if (!paymentId) return;
  try {
    const resp = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/mercadopago-webhook`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-mp-sync": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      },
      body: JSON.stringify({ type: "payment", data: { id: String(paymentId) }, source: "create-mp-payment-fallback" }),
    });
    if (!resp.ok) console.warn("[create-mp-payment] webhook fallback non-2xx", resp.status);
  } catch (e) {
    console.warn("[create-mp-payment] webhook fallback failed", (e as Error).message);
  }
}

const CLUB_PRODUCTS: Record<string, { id: string; name: string; slug: string; price: number; cover_image_url: null; description: string; period_days: number }> = {
  "clube-anual": {
    id: "club",
    name: "Clube dos Drinkeros · Anual",
    slug: "clube-anual",
    price: 97,
    cover_image_url: null,
    description: "Acesso por 12 meses ao Clube.",
    period_days: 365,
  },
  clube: {
    id: "club",
    name: "Clube dos Drinkeros · Mensal",
    slug: "clube",
    price: 9.9,
    cover_image_url: null,
    description: "Acesso por 30 dias ao Clube.",
    period_days: 30,
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method === 'GET') return new Response(JSON.stringify({public_club_offer_version:2,club_ab_attribution_version:1,black80_version:1,rand_timed_offer_version:1,meta_purchase_attribution_version:1}),{headers:{...corsHeaders,'Content-Type':'application/json'}});

  try {
    const mpToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!mpToken) throw new Error("MERCADOPAGO_ACCESS_TOKEN not configured");

    const body = await req.json();
    const {
      product_type,
      slug,
      fiscal, // dados fiscais coletados no checkout (CPF + endereço) — obrigatórios para NFS-e
      formData, // vindo do Brick: { token, payment_method_id, issuer_id, installments, payer:{email, identification}, transaction_amount }
    } = body || {};

    if (!["course", "ebook", "combo", "package", "club"].includes(product_type)) {
      throw new Error("Invalid product_type");
    }
    if (!slug) throw new Error("Missing slug");
    if (!formData || !formData.payment_method_id) throw new Error("Missing formData");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    let product: any = null;
    let clubPeriodDays = 0;
    if (product_type === "club") {
      const clubProd = CLUB_PRODUCTS[slug] || CLUB_PRODUCTS["clube-anual"];
      product = clubProd;
      clubPeriodDays = clubProd.period_days;
    } else {
      const table = TABLE_MAP[product_type as Exclude<ProductType, "club">];
      const { data: productData, error: productErr } = await supabase
        .from(table)
        .select("id, name, slug, price, cover_image_url, description")
        .eq("slug", slug)
        .maybeSingle();
      if (productErr || !productData) throw new Error("Produto não encontrado");
      product = productData;
    }
    if (!product.price || Number(product.price) <= 0) {
      throw new Error("Produto sem preço configurado");
    }

    // Identifica usuário logado e checa VIP
    let userId: string | null = null;
    let userEmail: string | null = null;
    let isVip = false;
    let introStartedAt: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      try {
        const supabaseAuth = createClient(
          Deno.env.get("SUPABASE_URL")!,
          Deno.env.get("SUPABASE_ANON_KEY")!,
        );
        const token = authHeader.replace("Bearer ", "");
        const { data } = await supabaseAuth.auth.getUser(token);
        if (data.user) {
          userId = data.user.id;
          userEmail = data.user.email ?? null;
          const { data: planV2 } = await supabase.rpc("get_user_plan_v2", { _user_id: userId });
          isVip = planV2 === "socio" || planV2 === "vitalicio";
          if (isVip) {
            const { data: planRow } = await supabase
              .from("user_plans").select("discount_intro_started_at").eq("user_id", userId).maybeSingle();
            introStartedAt = (planRow as any)?.discount_intro_started_at ?? null;
          }
        }
      } catch (_) { /* visitante */ }
    }

    if (product_type === "club" && !userId && !body.quiz_offer_token) {
      throw new Error("Faça login para assinar o Clube dos Drinkeros");
    }
    const quizQuote=body.quiz_offer_token ? await resolveQuizQuote(supabase,body.quiz_offer_token,product_type,slug,body.expected_amount) : null;
    const publicAmount = product_type === 'club' && product.slug === 'clube-anual' && !quizQuote
      ? await publicClubPrice(supabase,userId!,body.expected_amount,!!body.public_offer_token) : null;
    const publicOffer=publicAmount !== null;
    if (publicOffer) product = { ...product, price: publicAmount };

    // Desconto Jovem Bartender (≤24 anos): R$27 no clube-anual.
    let youthDiscount = false;
    if (product_type === "club" && product.slug === "clube-anual" && userId && !publicOffer && !quizQuote) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("birth_date")
        .eq("user_id", userId)
        .maybeSingle();
      const bd = (prof as any)?.birth_date as string | null;
      if (bd) {
        const d = new Date(bd);
        if (!isNaN(d.getTime())) {
          const now = new Date();
          let age = now.getFullYear() - d.getFullYear();
          const m = now.getMonth() - d.getMonth();
          if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
          if (age >= 14 && age <= 24) youthDiscount = true;
        }
      }
    }

    // Desconto escalonado (Sócio + Vitalício, sincroniza com src/lib/vipDiscount.ts)
    const VIP_INTRO_PERCENT = 80;
    const VIP_BASE_PERCENT = 50;
    const VIP_INTRO_WINDOW_DAYS = 7;
    let vipPercent = 0;
    if (isVip && product_type !== "club" && !quizQuote) {
      if (!introStartedAt) vipPercent = VIP_INTRO_PERCENT;
      else {
        const days = (Date.now() - new Date(introStartedAt).getTime()) / 86400000;
        vipPercent = days <= VIP_INTRO_WINDOW_DAYS ? VIP_INTRO_PERCENT : VIP_BASE_PERCENT;
      }
    }
    const applyDiscount = vipPercent > 0;
    const basePrice = Number(product.price);
    // Preço VIP fixo por produto (sincronizado com src/lib/vipDiscount.ts)
    const VIP_FIXED_PRICE_BY_SLUG: Record<string, number> = { "classicos-destilados": 197 };
    const vipFixed = VIP_FIXED_PRICE_BY_SLUG[product.slug];
    const vipPrice = product_type === "club"
      ? (youthDiscount ? 47 : basePrice)
      : applyDiscount
      ? (vipFixed !== undefined
        ? Math.min(vipFixed, basePrice)
        : Math.round(basePrice * (1 - vipPercent / 100) * 100) / 100)
      : basePrice;

    // ===== Cupom da segunda oferta (link enviado por e-mail) =====
    // O preço NUNCA vem do cliente: o token é revalidado aqui no servidor.
    let couponLeadId: string | null = null;
    let couponPrice: number | null = null;
    const couponToken = String(body?.coupon_token || "").trim();
    if (couponToken && couponToken.length <= 128 && product_type !== "club") {
      const { data: leadRow } = await supabase
        .from("landing_offer_leads")
        .select("id, page_key, email_sent_at, token_expires_at, redeemed_at")
        .eq("discount_token", couponToken)
        .maybeSingle();
      const lead = leadRow as any;
      const offer = lead ? OFFERS[lead.page_key] : undefined;
      const valid = !!lead && !!offer &&
        offer.productSlug === product.slug &&
        offer.productType === product_type &&
        !!lead.email_sent_at &&
        !lead.redeemed_at &&
        (!lead.token_expires_at || new Date(lead.token_expires_at).getTime() > Date.now());
      if (valid) {
        couponLeadId = lead.id;
        couponPrice = Math.min(offer!.couponPrice, basePrice);
      } else {
        console.log("[create-mp-payment] cupom inválido/expirado", { slug: product.slug });
      }
    }

    const campaign = product.slug==='rand' ? null : await loadBlack80(supabase);
    const normalPrice = quizQuote ? quizQuote.price : couponPrice !== null ? Math.min(couponPrice, vipPrice) : vipPrice;
    const timedRandPrice = await randTimedPaymentPrice(supabase,body,product_type,product.slug,normalPrice);
    const finalPrice = timedRandPrice ?? black80Price(product_type, product.slug, basePrice, normalPrice, campaign);
    if(black80Active(campaign) && product.slug!=='rand' && Number(body.expected_amount)!==finalPrice) {
      throw new Error('O preço foi atualizado. Recarregue a página e confira o valor antes de pagar.');
    }


    // ===== Dados fiscais (NFS-e/NIBO) — best effort, sem bloquear o pagamento =====
    // CPF e nome vêm do próprio formulário do Mercado Pago (Brick). O endereço é
    // coletado DEPOIS do pagamento (modal pós-compra) e a NFS-e só é emitida
    // quando ele estiver completo.
    const fiscalCpf = String(fiscal?.cpf || formData?.payer?.identification?.number || "").replace(/\D/g, "");
    let fiscalName = String(fiscal?.full_name || "").trim().replace(/\s+/g, " ");
    if (fiscalName.length < 3) {
      const mpName = [formData?.payer?.first_name, formData?.payer?.last_name]
        .filter(Boolean).join(" ").trim().replace(/\s+/g, " ");
      if (mpName.length >= 3) fiscalName = mpName;
    }
    if (fiscalName.length < 3 && userId) {
      const { data: profName } = await supabase
        .from("profiles").select("full_name").eq("user_id", userId).maybeSingle();
      fiscalName = String((profName as any)?.full_name || "").trim().replace(/\s+/g, " ");
    }

    // Persiste CPF/nome no perfil do usuário logado quando ainda não existirem.
    if (userId && (fiscalCpf.length === 11 || fiscalName.length >= 3)) {
      try {
        const { data: prof } = await supabase
          .from("profiles").select("cpf, full_name").eq("user_id", userId).maybeSingle();
        const patch: Record<string, string> = {};
        if (fiscalCpf.length === 11 && !(prof as any)?.cpf) patch.cpf = fiscalCpf;
        if (fiscalName.length >= 3 && !String((prof as any)?.full_name || "").trim()) patch.full_name = fiscalName;
        if (Object.keys(patch).length > 0) {
          const { error: upErr } = await supabase.from("profiles").update(patch).eq("user_id", userId);
          if (upErr) console.warn("[create-mp-payment] perfil não atualizado", upErr.message);
        }
      } catch (e) {
        console.warn("[create-mp-payment] falha ao persistir dados fiscais", (e as Error).message);
      }
    }



    const quizAttemptHash=quizQuote ? await quizPaymentHash(body.quiz_offer_token,quizQuote.product) : null;
    let externalRef = `${product_type}:${product.id}:${userId || "guest"}:${quizAttemptHash ? `quiz-${quizAttemptHash}` : Date.now()}`;
    const payerEmail = formData?.payer?.email || userEmail || "comprador@drinkeros.com";


    const randAttribution = randPaymentAttribution(product_type, product.slug, body);

    // Monta body do pagamento conforme método
    const isPix = formData.payment_method_id === "pix";
    const paymentBody: Record<string, unknown> = {
      transaction_amount: finalPrice,
      description: youthDiscount
        ? `${product.name} (Jovem Bartender)`
        : applyDiscount
        ? `${product.name} (Sócio do Clube -${vipPercent}%)`
        : product.name,
      payment_method_id: formData.payment_method_id,
      external_reference: externalRef,
      notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mercadopago-webhook`,
      statement_descriptor: "DRINKEROS",
      metadata: {
        ...randAttribution,
        ...(quizQuote?{...quizQuote.attribution,quiz_session_id:quizQuote.session_id,quiz_product:quizQuote.product,quiz_path:quizQuote.path}:{}),
        product_type,
        product_id: product.id,
        product_slug: product.slug,
        user_id: userId || "",
        vip_discount_applied: applyDiscount ? "true" : "false",
        vip_discount_percent: applyDiscount ? String(vipPercent) : "0",
        access_period_days: product_type === "club" ? String(clubPeriodDays) : "",
        youth_discount: youthDiscount ? "true" : "false",
        buyer_email: payerEmail,
        buyer_name: fiscalName,
        // CPF informado no Brick do MP — persistido no perfil pelo webhook para a NFS-e.
        buyer_cpf: fiscalCpf,

        // Endereço fiscal coletado no checkout (obrigatório para a NFS-e no NIBO).
        buyer_cep: String(fiscal?.cep || "").replace(/\D/g, ""),
        buyer_street: String(fiscal?.address_street || ""),
        buyer_number: String(fiscal?.address_number || ""),
        buyer_complement: String(fiscal?.address_complement || ""),
        buyer_neighborhood: String(fiscal?.address_neighborhood || ""),
        buyer_city: String(fiscal?.address_city || ""),
        buyer_state: String(fiscal?.address_state || ""),
      },
      payer: {
        email: payerEmail,
        ...(formData?.payer?.identification ? { identification: formData.payer.identification } : {}),
      },
    };

    if (!isPix) {
      paymentBody.token = formData.token;
      paymentBody.installments = formData.installments || 1;
      if (formData.issuer_id) paymentBody.issuer_id = formData.issuer_id;
    }

    let idempotencyKey = quizAttemptHash ? `quiz-${quizAttemptHash}` : `${externalRef}:${Math.random().toString(36).slice(2, 10)}`;

    const campaignNow=product.slug==='rand'?null:await loadBlack80(supabase);
    if(black80Price(product_type,product.slug,basePrice,normalPrice,campaignNow)!==finalPrice) throw new Error('A promoção foi atualizada. Confira o novo valor antes de pagar.');
    if(quizQuote)await resolveQuizQuote(supabase,body.quiz_offer_token,product_type,slug,finalPrice);
    if(!quizQuote&&product_type==='club'&&product.slug==='clube-anual')await publicClubPrice(supabase,userId!,finalPrice,!!body.public_offer_token);
    if(quizQuote&&quizAttemptHash){
      const claim=await supabase.rpc('quiz_claim_payment',{_hash:quizAttemptHash,_session:quizQuote.session_id,_product:quizQuote.product,_amount:finalPrice});
      if(claim.error)throw Error('Não foi possível preparar o pagamento. Tente novamente.');
      if(!claim.data)return new Response(JSON.stringify({error:'Já existe uma tentativa deste pagamento. Aguarde a confirmação; não pague novamente.',code:'quiz_payment_pending'}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    }
    if(quizAttemptHash){
      const attempt=await supabase.from('quiz_payment_attempts').select('attempt_id').eq('token_hash',quizAttemptHash).single();
      if(attempt.error)throw Error('Não foi possível preparar a tentativa.');
      externalRef+=`:${attempt.data.attempt_id}`;paymentBody.external_reference=externalRef;idempotencyKey=`quiz-${attempt.data.attempt_id}`;
      const saved=await supabase.from('quiz_payment_attempts').update({external_reference:externalRef}).eq('token_hash',quizAttemptHash);if(saved.error)throw Error('Não foi possível preparar o pagamento.');
    }
    await saveMetaTrackingContext(supabase, externalRef, body.meta_tracking, req);
    const mpResp = await fetch(`${MP_API}/v1/payments`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${mpToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(paymentBody),
    });

    const mpData = await mpResp.json();
    if (!mpResp.ok) {
      if(quizAttemptHash&&mpResp.status<500)await supabase.from('quiz_payment_attempts').update({status:'failed'}).eq('token_hash',quizAttemptHash);
      console.error("[create-mp-payment] MP error:", mpData);
      throw new Error(mpData?.message || "Falha ao processar pagamento");
    }

    if(quizAttemptHash)await supabase.from('quiz_payment_attempts').update({status:'accepted',mp_id:String(mpData.id)}).eq('token_hash',quizAttemptHash);
    if(quizQuote)await recordQuizPayment(supabase,quizQuote,'mercado_pago',String(mpData.id),String(product.id),finalPrice);
    if(product_type==='club')await recordClubAbAttribution(supabase,body.club_ab_variant,{payment_id:String(mpData.id)});

    console.log("[create-mp-payment] payment created:", {
      id: mpData.id,
      status: mpData.status,
      method: mpData.payment_method_id,
      external_reference: externalRef,
    });

    // Rede de segurança: cartão aprovado volta na hora e às vezes o webhook do MP não chega.
    // Chamamos o mesmo processador de webhook de forma interna/idempotente para registrar venda e liberar acesso.
    if (mpData?.status === "approved") {
      await invokeWebhookFallback(mpData.id);
    }

    // Trava anti-constrangimento: quem já iniciou/concluiu o pagamento deste
    // produto nunca deve receber o e-mail com o preço menor.
    try {
      const leadEmail = normalizeEmail(payerEmail);
      const offerForProduct = Object.values(OFFERS).find(
        (o) => o.productSlug === product.slug && o.productType === product_type,
      );
      if (offerForProduct && leadEmail && leadEmail !== "comprador@drinkeros.com") {
        await supabase
          .from("landing_offer_leads")
          .update({
            ineligible_at: new Date().toISOString(),
            ineligible_reason: `payment:${mpData.status}`,
          })
          .eq("page_key", offerForProduct.pageKey)
          .ilike("email", leadEmail)
          .is("ineligible_at", null)
          .is("email_sent_at", null);
      }
      if (couponLeadId) {
        await supabase
          .from("landing_offer_leads")
          .update({ redeemed_at: new Date().toISOString() })
          .eq("id", couponLeadId)
          .is("redeemed_at", null);
      }
    } catch (e) {
      console.warn("[create-mp-payment] offer lead update falhou:", (e as Error).message);
    }



    // Para Pix retorna o QR code; para cartão retorna status.
    // IMPORTANTE: o MP também devolve point_of_interaction em pagamentos de cartão
    // (com transaction_data vazio). Só consideramos Pix quando o método é pix E existe QR.
    const poi = mpData.point_of_interaction?.transaction_data;
    const pixData = isPix && poi && (poi.qr_code || poi.qr_code_base64) ? poi : null;

    // E-mail com o código Pix (copia e cola) para o comprador concluir o pagamento.
    if (pixData && payerEmail && payerEmail !== "comprador@drinkeros.com") {
      try {
        const amountFormatted = new Intl.NumberFormat("pt-BR", {
          style: "currency", currency: "BRL",
        }).format(finalPrice);
        const mailRes = await sendTemplateEmailWithLog(supabase, {
          templateName: "pix-payment-pending",
          recipientEmail: payerEmail,
          idempotencyKey: `pix-pending:mercado_pago:${mpData.id}`,
          templateData: {
            userName: fiscalName ? fiscalName.split(" ")[0] : undefined,
            productName: product.name,
            amountFormatted,
            pixCode: pixData.qr_code,
            ticketUrl: pixData.ticket_url,
          },
        });
        if (!mailRes.success) console.warn("[create-mp-payment] e-mail Pix falhou:", mailRes.error);
      } catch (e) {
        console.warn("[create-mp-payment] e-mail Pix exceção:", (e as Error).message);
      }
    }




    return new Response(
      JSON.stringify({
        id: mpData.id,
        status: mpData.status,
        status_detail: mpData.status_detail,
        payment_method_id: mpData.payment_method_id,
        installments: mpData.installments,
        product_slug: product.slug,
        product_id: product.id,
        product_name: product.name,
        amount: finalPrice,
        currency: "BRL",
        pix: pixData ? {
          qr_code: pixData.qr_code,
          qr_code_base64: pixData.qr_code_base64,
          ticket_url: pixData.ticket_url,
        } : null,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    if(err instanceof RandTimedPriceChanged)return new Response(JSON.stringify({error:err.message,code:'rand_price_changed',amount:err.amount}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    if(err instanceof QuizPriceChanged)return new Response(JSON.stringify({error:err.message,code:'quiz_price_changed',amount:err.amount}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    if (err instanceof PublicClubPriceChanged) return new Response(JSON.stringify({error:err.message,code:'public_club_price_changed',amount:err.amount}),{status:409,headers:{...corsHeaders,'Content-Type':'application/json'}});
    console.error("[create-mp-payment]", err);
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
