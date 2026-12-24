import { randPaymentAttribution } from '../_shared/randOfferAttribution.ts';
import { verifyCartPayment } from '../_shared/cart.ts';
import { paidMonthlyPeriod } from "../_shared/clubMonthly.ts";
// Webhook do Mercado Pago: recebe notificações de pagamento, busca detalhes via API,
// registra evento e libera acesso ao produto (curso/ebook/combo/pacote) quando approved.
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { fireCapiPurchaseFromWebhook } from "../_shared/metaCapi.ts";
import {
  resolveBuyerUser,
  logPurchaseResolutionFailure,
} from "../_shared/resolveBuyerUser.ts";
import { sendPurchaseEmails } from "../_shared/sendPurchaseEmails.ts";

const SITE_URL = Deno.env.get("SITE_URL") || "https://drinkeros.lovable.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MP_API = "https://api.mercadopago.com";

const ACCESS_TABLE_MAP: Record<string, { table: string; fk: string }> = {
  course: { table: "user_courses", fk: "course_id" },
  ebook: { table: "user_ebooks", fk: "ebook_id" },
  combo: { table: "user_combos", fk: "combo_id" },
  package: { table: "user_packages", fk: "package_id" },
};

async function recordPurchase(supabase: any, p: {
  userId: string;
  productId?: string | null;
  productName: string;
  productType: string;
  niboOrderId?: string | null;
  amountPaid: number;
  currency: string;
  status: string;
  transactionId: string;
  metadata?: Record<string, unknown>;
  buyerEmail?: string | null;
  buyerName?: string | null;
  userWasCreated?: boolean;
  recordedCart?: boolean;
  trackingReference?: string | null;
}) {
  if (!p.transactionId || !(p.amountPaid > 0)) return;
  const { data: recorded } = await supabase.from("purchases").select("user_was_created,status").eq("gateway","mercado_pago").eq("transaction_id",p.transactionId).maybeSingle();
  const buyerWasCreated = !!p.userWasCreated || recorded?.user_was_created === true;
  if(p.recordedCart && recorded?.status!=='approved')return;
  // Cart access + financial header were committed atomically. Enrich only;
  // never turn a concurrently refunded charge back into an approved purchase.
  const { error } = p.recordedCart ? await supabase.from('purchases').update({
    metadata:{...p.metadata,...(p.trackingReference?{meta_tracking_reference:p.trackingReference}:{})},buyer_email:p.buyerEmail??null,buyer_name:p.buyerName??null,
  }).eq('gateway','mercado_pago').eq('transaction_id',p.transactionId).eq('status','approved') : await supabase.from("purchases").upsert(
    {
      user_id: p.userId,
      product_id: p.productId ?? null,
      product_name: p.productName,
      product_type: p.productType,
      gateway: "mercado_pago",
      amount_paid: p.amountPaid,
      currency: (p.currency || "BRL").toUpperCase(),
      status: p.status,
      transaction_id: p.transactionId,
      metadata: {...p.metadata,...(p.trackingReference?{meta_tracking_reference:p.trackingReference}:{})},
      buyer_email: p.buyerEmail ?? null,
      buyer_name: p.buyerName ?? null,
      user_was_created: buyerWasCreated,
    },
    { onConflict: "gateway,transaction_id" },
  );
  if(error&&p.recordedCart)throw error;
  if (error) console.error("[mp-webhook] purchases-upsert-error", error);

  // Dispara Purchase via Meta Conversions API (server-side, à prova de adblock/ITP)
  await fireCapiPurchaseFromWebhook(supabase, {
    userId: p.userId,
    transactionId: p.transactionId,
    gateway: "mercado_pago",
    amount: p.amountPaid,
    currency: p.currency || "BRL",
    productName: p.productName,
    productType: p.productType,
    productId: p.productId ?? null,
    trackingReference: p.trackingReference,
    buyerEmail: p.buyerEmail,
    buyerName: p.buyerName,
  });

  // E-mails pós-compra (account-created se conta criada agora + purchase-confirmed sempre).
  // Lock atômico via purchases.emails_dispatched_at garante envio único em reenvios.
  if (!error && p.buyerEmail) {
    await sendPurchaseEmails(supabase, {
      gateway: "mercado_pago",
      transactionId: p.transactionId,
      userId: p.userId,
      email: p.buyerEmail,
      fullName: p.buyerName ?? null,
      wasCreated: buyerWasCreated,
      productName: p.productName,
      productType: p.productType,
      amountPaid: p.amountPaid,
      currency: p.currency || "BRL",
      siteUrl: p.metadata?.guest_checkout_id ? "https://drinkeros.com" : SITE_URL,
      secureSetup: !!p.metadata?.guest_checkout_id,
    });
  }

  // Dispara sync NIBO em tempo real (fire-and-forget). Cron 5min é a rede de segurança.
  try {
    const body = p.niboOrderId ? { order_id: p.niboOrderId } : { auto: true };
    supabase.functions.invoke("nibo-sync-payment", {
      body,
      headers: { "x-internal-nibo-sync": Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "" },
    })
      .catch((e: unknown) => console.warn("[mp-webhook] nibo-invoke-failed", e));
  } catch (e) {
    console.warn("[mp-webhook] nibo-invoke-threw", e);
  }
}

/** Resolve ou cria conta do comprador. Em caso de falha, loga e retorna null. */
async function resolveOrCreateBuyer(supabase: any, args: {
  email?: string | null;
  fullName?: string | null;
  knownUserId?: string | null;
  transactionId?: string | null;
  productType?: string | null;
  productId?: string | null;
  rawPayload?: Record<string, unknown>;
}) {
  const res = await resolveBuyerUser(supabase, {
    email: args.email,
    fullName: args.fullName,
    knownUserId: args.knownUserId,
  });
  if (!res.userId) {
    await logPurchaseResolutionFailure(supabase, {
      gateway: "mercado_pago",
      transactionId: args.transactionId,
      payerEmail: args.email ?? null,
      payerName: args.fullName ?? null,
      productType: args.productType ?? null,
      productId: args.productId ?? null,
      errorMessage: (res as any).error || "unknown",
      rawPayload: args.rawPayload || {},
    });
    console.warn("[mp-webhook] buyer-resolve-failed:", { email: args.email, error: (res as any).error });
    return null;
  }
  // Emails pós-compra são disparados após recordPurchase ter sucesso (via sendPurchaseEmails).
  return res;
}

async function grantClubAccess(supabase: any, userId: string, payment: any, paymentId: string, periodDays: number): Promise<string | null> {
  const now = new Date();
  let periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  if (periodDays >= 365) {
    const grant = await supabase.rpc('grant_club_annual_payment', {_user_id:userId,_payment_id:String(paymentId),_paid_at:payment?.date_approved || now.toISOString()});
    if (grant.error) throw grant.error;
    if (grant.data) periodEnd = new Date(grant.data);
  }

  const { data: existingPayment } = await supabase
    .from("vip_payments")
    .select("id")
    .eq("metadata->>mercadopago_payment_id", String(paymentId))
    .maybeSingle();

  if (existingPayment?.id) return existingPayment.id;

  const { data: createdPayment } = await supabase.from("vip_payments").insert({
    user_id: userId,
    amount: Number(payment?.transaction_amount || 0),
    currency: String(payment?.currency_id || "BRL").toUpperCase(),
    status: "paid",
    payment_method: payment?.payment_method_id === "pix" ? "pix" : "card",
    paid_at: now.toISOString(),
    period_start: now.toISOString(),
    period_end: periodEnd.toISOString(),
    metadata: { mercadopago_payment_id: String(paymentId), source: "mercadopago" },
  }).select("id").maybeSingle();

  if (periodDays < 365) {
    const grant = await supabase.rpc('grant_club_monthly_period', {_user_id:userId,_start:now.toISOString(),_end:periodEnd.toISOString()});
    if (grant.error) throw grant.error;
  }

  return createdPayment?.id ?? null;
}

async function verifyMpSignature(req: Request, rawBody: string, dataId: string | null): Promise<boolean> {
  const secret = Deno.env.get("MP_WEBHOOK_SECRET");
  if (!secret) {
    console.error("[mp-webhook] MP_WEBHOOK_SECRET not configured");
    return false;
  }
  const sigHeader = req.headers.get("x-signature") || "";
  const requestId = req.headers.get("x-request-id") || "";
  const parts = Object.fromEntries(sigHeader.split(",").map((kv) => {
    const i = kv.indexOf("=");
    return i > 0 ? [kv.slice(0, i).trim(), kv.slice(i + 1).trim()] : [kv.trim(), ""];
  }));
  const ts = parts["ts"];
  const v1 = parts["v1"];
  if (!ts || !v1 || !dataId) return false;
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === v1;
}

function getNested(obj: any, path: string): unknown {
  return path.split(".").reduce((acc, key) => acc && typeof acc === "object" ? acc[key] : undefined, obj);
}

function extractResourceFromNotification(body: any, url: URL): { topic: string | null; resourceId: string | null } {
  const rawTopic =
    body?.type ||
    body?.topic ||
    url.searchParams.get("topic") ||
    url.searchParams.get("type") ||
    null;

  const rawResource =
    body?.data?.id ||
    body?.data_id ||
    getNested(body, "data.id") ||
    url.searchParams.get("id") ||
    url.searchParams.get("data.id") ||
    url.searchParams.get("data_id") ||
    body?.resource ||
    url.searchParams.get("resource") ||
    null;

  let topic = rawTopic ? String(rawTopic) : null;
  let resourceId = rawResource ? String(rawResource) : null;

  // Formato IPN legado: { topic: "payment", resource: "https://api.mercadopago.com/v1/payments/123" }
  // ou resource="/v1/payments/123". Antes isso tentava buscar o URL inteiro como id e ignorava a venda.
  const resourceText = resourceId || "";
  const paymentMatch = resourceText.match(/\/v1\/payments\/(\d+)/i) || resourceText.match(/payments\/(\d+)/i);
  if (paymentMatch?.[1]) {
    topic = topic || "payment";
    resourceId = paymentMatch[1];
  }

  const authorizedMatch = resourceText.match(/\/authorized_payments\/([^/?#]+)/i) || resourceText.match(/authorized_payments\/([^/?#]+)/i);
  if (authorizedMatch?.[1]) {
    topic = topic || "authorized_payment";
    resourceId = authorizedMatch[1];
  }

  const preapprovalMatch = resourceText.match(/\/preapproval\/([^/?#]+)/i) || resourceText.match(/preapproval\/([^/?#]+)/i);
  if (preapprovalMatch?.[1]) {
    topic = topic || "preapproval";
    resourceId = preapprovalMatch[1];
  }

  if (topic === "payment.created" || topic === "payment.updated") topic = "payment";
  if (topic === "subscription_preapproval") topic = "preapproval";
  if (topic === "subscription_authorized_payment") topic = "authorized_payment";

  return { topic, resourceId };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const mpToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
    if (!mpToken) throw new Error("MERCADOPAGO_ACCESS_TOKEN not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const url = new URL(req.url);
    const rawBody = await req.text();
    let body: any = {};
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { body = {}; }

    const { topic, resourceId } = extractResourceFromNotification(body, url);

    // Admin replay path: requires server-side replay secret. Bypass MP signature.
    const replaySecret = Deno.env.get("MP_REPLAY_SECRET");
    const replayHeader = req.headers.get("x-internal-replay-secret");
    const internalSyncHeader = req.headers.get("x-internal-mp-sync");
    const isInternalSync = !!(internalSyncHeader && internalSyncHeader === (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""));
    const isAdminReplay = !!(replaySecret && replayHeader && replayHeader === replaySecret) || isInternalSync;

    // Verificação de assinatura é best-effort: se falhar, registramos como suspeito
    // mas SEGUIMOS processando. A validação autoritativa é o fetch via MP API com
    // nosso ACCESS_TOKEN (atacante não consegue forjar um payment_id que retorne
    // status=approved no NOSSO merchant). Isso evita perder vendas reais quando
    // headers de assinatura chegam ausentes/divergentes (já vimos casos em PIX).
    let signatureOk = true;
    if (!isAdminReplay) {
      signatureOk = await verifyMpSignature(req, rawBody, resourceId ? String(resourceId) : null);
      if (!signatureOk) {
        console.warn("[mp-webhook] signature verification failed (continuing; MP API fetch will validate)", { topic, resourceId });
        try {
          await supabase.from("webhook_purchase_logs").insert({
            gateway: "mercado_pago",
            transaction_id: resourceId ? String(resourceId) : null,
            error_message: "signature_invalid_soft_continue",
            raw_payload: { topic, resourceId, headers: { "x-request-id": req.headers.get("x-request-id") || null, has_signature: !!req.headers.get("x-signature") } },
          });
        } catch (_) { /* best-effort */ }
      }
    }

    console.log("[mp-webhook] received:", { topic, resourceId, adminReplay: isAdminReplay, signatureOk });


    // ============ Assinatura recorrente do Clube (preapproval) ============
    if ((topic === "preapproval" || topic === "subscription_preapproval") && resourceId) {
      const r = await fetch(`${MP_API}/preapproval/${resourceId}`, {
        headers: { "Authorization": `Bearer ${mpToken}` },
      });
      const pre = await r.json();
      if (!r.ok) {
        console.error("[mp-webhook] preapproval fetch failed:", pre);
        return new Response(JSON.stringify({ ok: false }), { status: 200, headers: corsHeaders });
      }
      console.log("[mp-webhook] preapproval status:", pre?.status);
      return new Response(JSON.stringify({ ok: true, preapproval: pre?.status }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============ Cobrança recorrente da assinatura (authorized_payment) ============
    if ((topic === "subscription_authorized_payment" || topic === "authorized_payment") && resourceId) {
      const r = await fetch(`${MP_API}/authorized_payments/${resourceId}`, {
        headers: { "Authorization": `Bearer ${mpToken}` },
      });
      const ap = await r.json();
      if (!r.ok) {
        console.error("[mp-webhook] authorized_payment fetch failed:", ap);
        return new Response(JSON.stringify({ ok: false }), { status: 200, headers: corsHeaders });
      }
      if (ap?.status !== "approved" && ap?.payment?.status !== "approved") {
        return new Response(JSON.stringify({ ok: true, status: ap?.status }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const preapprovalId = ap?.preapproval_id;
      const preR = await fetch(`${MP_API}/preapproval/${preapprovalId}`, {
        headers: { "Authorization": `Bearer ${mpToken}` },
      });
      const pre = await preR.json();
      const externalRef = pre?.external_reference as string | undefined;
      const guestId = externalRef?.startsWith("club-guest:") ? externalRef.split(":")[1] : null;
      let guest: any = null;
      if (guestId) {
        const result = await supabase.from("club_guest_checkouts").select("id,email,amount,billing_months").eq("id",guestId).maybeSingle();
        if(result.error || !result.data || Number(result.data.amount)!==Number(ap?.transaction_amount || pre?.auto_recurring?.transaction_amount)) throw new Error("Invalid guest subscription");
        guest=result.data;
      }
      const monthlyB = guest?.billing_months === 1;
      let monthlyPeriod: ReturnType<typeof paidMonthlyPeriod> | null = null;
      if (monthlyB) {
        if (pre?.auto_recurring?.frequency !== 1 || pre?.auto_recurring?.frequency_type !== 'months' || Number(pre?.auto_recurring?.transaction_amount) !== 7 || !ap?.payment?.id) throw Error('Invalid monthly subscription');
        const paidResponse = await fetch(`${MP_API}/v1/payments/${encodeURIComponent(ap.payment.id)}`, {headers:{Authorization:`Bearer ${mpToken}`}});
        if (!paidResponse.ok) throw Error('Cannot verify monthly payment');
        monthlyPeriod = paidMonthlyPeriod(await paidResponse.json());
      }
      const payerEmail = guest?.email || pre?.payer_email;
      const payerName = pre?.payer_first_name || null;
      const knownUserId = externalRef?.startsWith("club:") ? (externalRef.split(":")[1] || null) : null;

      const resolved = await resolveOrCreateBuyer(supabase, {
        email: payerEmail,
        fullName: payerName,
        knownUserId,
        transactionId: String(resourceId),
        productType: "club",
        productId: null,
        rawPayload: { topic, resourceId, preapprovalId, externalRef },
      });
      if (!resolved) {
        return new Response(JSON.stringify({ ok: true, pending_user: true }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const userId = resolved.userId;

      const isAnnual = pre?.auto_recurring?.frequency === 12;
      const now = new Date();
      let periodEnd = monthlyPeriod?.end || new Date(now.getTime() + (isAnnual ? 365 : 31) * 24 * 60 * 60 * 1000);
      // Same existing purchase/idempotency key, shared with the admin report.
      // A subscription ID cannot identify a charge: each renewal is a new sale.
      const purchaseTransactionId = guest && ap?.payment?.id ? String(ap.payment.id) : String(resourceId);
      if (isAnnual) {
        const grant = await supabase.rpc('grant_club_annual_payment', {_user_id:userId,_payment_id:purchaseTransactionId,_paid_at:ap?.payment?.date_approved || ap?.debit_date || now.toISOString()});
        if (grant.error) throw grant.error;
        if (grant.data) periodEnd = new Date(grant.data);
      }


      const { data: existing } = await supabase
        .from("vip_payments").select("id,metadata")
        .eq("metadata->>mp_authorized_payment_id", String(resourceId))
        .maybeSingle();

      let vipPaymentId: string | null = existing?.id ?? null;
      if (!vipPaymentId) {
        const { data: createdVip } = await supabase.from("vip_payments").insert({
          user_id: userId,
          amount: Number(ap?.transaction_amount || pre?.auto_recurring?.transaction_amount || 0),
          currency: "BRL",
          status: "paid",
          payment_method: "card",
          paid_at: now.toISOString(),
          period_start: (monthlyPeriod?.start || now).toISOString(),
          period_end: periodEnd.toISOString(),
          metadata: {
            source: "mercadopago",
            mp_authorized_payment_id: String(resourceId),
            mp_preapproval_id: String(preapprovalId),
            purchase_transaction_id: purchaseTransactionId,
          },
        }).select("id").maybeSingle();
        vipPaymentId = createdVip?.id ?? null;
      } else if (existing && existing.metadata?.purchase_transaction_id !== purchaseTransactionId) {
        const { error: referenceError } = await supabase.from("vip_payments").update({
          metadata: { ...existing.metadata, purchase_transaction_id: purchaseTransactionId },
        }).eq("id", vipPaymentId);
        if (referenceError) throw referenceError;
      }

      if (monthlyPeriod) {
        const grant = await supabase.rpc('grant_club_monthly_period', {_user_id:userId,_start:monthlyPeriod.start.toISOString(),_end:monthlyPeriod.end.toISOString()});
        if (grant.error) throw grant.error;
      } else if (!isAnnual) {
        const grant = await supabase.rpc('grant_club_monthly_period', {_user_id:userId,_start:now.toISOString(),_end:periodEnd.toISOString()});
        if (grant.error) throw grant.error;
      }

      await recordPurchase(supabase, {
        trackingReference: externalRef,
        userId,
        productId: null,
        productName: isAnnual ? "Clube dos Drinkeros · Anual" : "Clube dos Drinkeros · Mensal",
        productType: "club",
        amountPaid: Number(ap?.transaction_amount || pre?.auto_recurring?.transaction_amount || 0),
        currency: "BRL",
        status: "approved",
        transactionId: purchaseTransactionId,
        niboOrderId: vipPaymentId ? `vip:${vipPaymentId}` : null,
        metadata: { mp_preapproval_id: String(preapprovalId), ...(guest ? {guest_checkout_id:guest.id}: {}) },
        buyerEmail: payerEmail,
        buyerName: payerName,
        userWasCreated: resolved.wasCreated,
      });

      return new Response(JSON.stringify({ ok: true, recurring: true }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const paymentId = resourceId;
    if (topic !== "payment" || !paymentId) {
      if (!topic || !paymentId) {
        try {
          await supabase.from("webhook_purchase_logs").insert({
            gateway: "mercado_pago",
            transaction_id: paymentId ? String(paymentId) : null,
            error_message: "ignored_missing_topic_or_resource",
            raw_payload: { body, query: Object.fromEntries(url.searchParams.entries()) },
          });
        } catch (_) { /* best-effort */ }
      }
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Busca detalhes do pagamento
    const payResp = await fetch(`${MP_API}/v1/payments/${paymentId}`, {
      headers: { "Authorization": `Bearer ${mpToken}` },
    });
    const payment = await payResp.json();

    if (!payResp.ok) {
      console.error("[mp-webhook] failed to fetch payment:", payment);
      return new Response(JSON.stringify({ ok: false }), { status: 200, headers: corsHeaders });
    }

    // Cart orders never fall through to the legacy single-product parser.
    if (String(payment?.external_reference || '').startsWith('cart:')) {
      try {
        const orderId=String(payment.external_reference).slice(5);
        const result=await supabase.from('cart_orders').select('*').eq('id',orderId).single();
        if(result.error)throw result.error;
        const order=result.data;
        verifyCartPayment(order,payment);
        const refunded=Math.round(Number(payment.transaction_amount_refunded||0)*100);
        if(refunded>0||['refunded','charged_back'].includes(payment.status)){
          const amount=payment.status==='charged_back'||payment.status==='refunded'?order.total_cents:refunded;
          if(amount>order.total_cents||amount<0)throw Error('Invalid cart refund');
          const updated=await supabase.rpc('record_cart_refund',{_order_id:order.id,_payment_id:String(payment.id),_refund_cents:amount,_paid_at:payment.date_approved});
          if(updated.error)throw updated.error;
          console.warn('[mp-webhook] cart_refund_access_review_required',{order_id:order.id,payment_id:String(payment.id)});
          return new Response(JSON.stringify({ok:true,refund:true}),{headers:corsHeaders});
        }
        if(payment.status!=='approved')return new Response(JSON.stringify({ok:true,status:payment.status}),{headers:corsHeaders});
        const grant=await supabase.rpc('fulfill_cart_order',{_order_id:order.id,_payment_id:String(payment.id),_total_cents:order.total_cents,_paid_at:payment.date_approved});
        if(grant.error)throw grant.error;
        const buyer=await supabase.auth.admin.getUserById(order.user_id);
        if(buyer.error)throw buyer.error;
        await recordPurchase(supabase,{
          trackingReference: payment.external_reference,
          userId:order.user_id,recordedCart:true,productType:'cart',productName:order.items.map((l:any)=>l.name).join(' + '),
          amountPaid:order.total_cents/100,currency:'BRL',status:'approved',transactionId:String(payment.id),
          buyerEmail:buyer.data.user?.email,metadata:{app:'drinkeros',cart_order_id:order.id,payment_method:payment.payment_method_id==='pix'?'pix':'card'},
        });
        return new Response(JSON.stringify({ok:true,cart:true}),{headers:corsHeaders});
      } catch(error) {
        console.error('[mp-webhook] cart-fulfillment-failed',error);
        // Retryable. Never acknowledge a cart whose atomic grant did not finish.
        return new Response(JSON.stringify({ok:false}),{status:500,headers:corsHeaders});
      }
    }

    const status = payment?.status; // approved, pending, rejected, refunded, etc.
    const externalRef = payment?.external_reference as string | undefined;
    const metadata = payment?.metadata || {};
    // MP frequentemente mascara payer.email na consulta do pagamento (ex.: "XXXXXXX").
    // Prioridade: override (replay admin) > metadata.buyer_email (salvo no checkout) > payer.email válido.
    const isValidEmail = (e: unknown): e is string =>
      typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
    const overrideEmail = isAdminReplay ? body?.override_email : null;
    const rawPayerEmail = payment?.payer?.email;
    let payerEmail =
      (isValidEmail(overrideEmail) ? overrideEmail.trim().toLowerCase() : null) ||
      (isValidEmail(metadata?.buyer_email) ? String(metadata.buyer_email).trim().toLowerCase() : null) ||
      (isValidEmail(rawPayerEmail) ? String(rawPayerEmail).trim().toLowerCase() : null);
    if (!payerEmail && rawPayerEmail) {
      console.warn("[mp-webhook] payer email invalid/masked:", rawPayerEmail);
    }
    const payerName = [payment?.payer?.first_name, payment?.payer?.last_name].filter(Boolean).join(" ") || null;

    if(externalRef?.startsWith("club-guest:")) {
      const guestId=externalRef.split(":")[1];
      const result=await supabase.from("club_guest_checkouts").select("id,email,amount,method,billing_months").eq("id",guestId).maybeSingle();
      if(result.error || !result.data || Number(result.data.amount)!==Number(payment.transaction_amount))throw new Error("Invalid guest payment");
      if(result.data.billing_months===1)throw Error("Monthly access requires an approved subscription invoice");
      payerEmail=result.data.email;
      metadata.product_type="club";metadata.product_id="club";metadata.product_slug="clube-anual";metadata.access_period_days=365;metadata.guest_checkout_id=guestId;
      // Guest references never supply an authenticated user ID.
      delete metadata.user_id;
    }

    if (status !== "approved") {
      console.log("[mp-webhook] payment not approved, status:", status);
      return new Response(JSON.stringify({ ok: true, status }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ============ Pagamento aprovado: liberar acesso ============
    let productType = metadata.product_type as string | undefined;
    let productId = metadata.product_id as string | undefined;
    let knownUserId = (metadata.user_id as string | undefined) || null;

    // Cobrança recorrente do Clube vem via topic=payment SEM metadata custom.
    // Detecta pelo external_reference: "club:<userId>:<slug>:<ts>".
    if ((!productType || !productId) && typeof externalRef === "string" && externalRef.startsWith("club:")) {
      const parts = externalRef.split(":");
      const refUserId = parts[1] || null;
      const refSlug = parts[2] || "clube-anual";
      productType = "club";
      productId = "club";
      knownUserId = knownUserId || refUserId;
      (metadata as any).product_type = "club";
      (metadata as any).product_id = "club";
      (metadata as any).product_slug = refSlug;
      (metadata as any).access_period_days = refSlug === "clube-anual" ? 365 : 30;
      (metadata as any).recurring = true;
      console.log("[mp-webhook] recurring club charge detected via external_reference:", { externalRef, refUserId, refSlug });
    }

    if (!productType || !productId || (productType !== "club" && !ACCESS_TABLE_MAP[productType])) {
      await logPurchaseResolutionFailure(supabase, {
        gateway: "mercado_pago",
        transactionId: String(paymentId),
        payerEmail,
        payerName,
        productType: productType || null,
        productId: productId || null,
        errorMessage: `metadata_invalid: type=${productType} id=${productId}`,
        rawPayload: { externalRef, metadata },
      });
      throw new Error(`Metadata inválido: type=${productType} id=${productId}`);
    }

    // Resolve OU cria conta via helper compartilhado (mesma regra do Stripe)
    const resolved = await resolveOrCreateBuyer(supabase, {
      email: payerEmail,
      fullName: payerName,
      knownUserId,
      transactionId: String(paymentId),
      productType,
      productId,
      rawPayload: { externalRef, metadata, payment_id: paymentId },
    });
    if (!resolved) {
      // Não considera compra resolvida; admin verá em webhook_purchase_logs.
      return new Response(JSON.stringify({ ok: true, pending_user: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = resolved.userId;

    // Persiste CPF + endereço informados no checkout quando o perfil ainda não tem —
    // sem isso o NIBO recusa a emissão da NFS-e ("comprador sem CPF/CNPJ" / endereço incompleto).
    try {
      const md = (metadata as any) || {};
      const cpfFromCheckout = String(
        md.buyer_cpf || payment?.payer?.identification?.number || ""
      ).replace(/\D/g, "");
      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name, cpf, cep, address_street, address_number, address_neighborhood, address_city, address_state")
        .eq("user_id", userId)
        .maybeSingle();

      const update: Record<string, unknown> = {};
      if (
        (cpfFromCheckout.length === 11 || cpfFromCheckout.length === 14) &&
        (!prof?.cpf || String(prof.cpf).replace(/\D/g, "").length < 11)
      ) {
        update.cpf = cpfFromCheckout;
      }

      const nameFromCheckout = String(md.buyer_name || payerName || "").trim();
      if (nameFromCheckout.length >= 3 && (!prof?.full_name || String(prof.full_name).trim().length < 3)) {
        update.full_name = nameFromCheckout;
      }


      const cep = String(md.buyer_cep || "").replace(/\D/g, "");
      const hasAddress =
        cep.length === 8 &&
        md.buyer_street && md.buyer_number && md.buyer_neighborhood && md.buyer_city && md.buyer_state;
      const profileAddressIncomplete =
        !prof?.cep || !prof?.address_street || !prof?.address_number ||
        !prof?.address_neighborhood || !prof?.address_city || !prof?.address_state;

      if (hasAddress && profileAddressIncomplete) {
        update.cep = cep;
        update.address_street = String(md.buyer_street);
        update.address_number = String(md.buyer_number);
        update.address_complement = md.buyer_complement ? String(md.buyer_complement) : null;
        update.address_neighborhood = String(md.buyer_neighborhood);
        update.address_city = String(md.buyer_city);
        update.address_state = String(md.buyer_state).toUpperCase().slice(0, 2);
      }

      if (Object.keys(update).length > 0) {
        let { error: upErr } = await supabase.from("profiles").update(update).eq("user_id", userId);
        // CPF já usado por outro perfil (cadastro duplicado): salva o restante.
        if (upErr && (upErr.code === "23505" || /profiles_cpf_key|duplicate key/i.test(upErr.message))) {
          const { cpf: _cpf, ...rest } = update as Record<string, unknown>;
          if (Object.keys(rest).length > 0) {
            const retry = await supabase.from("profiles").update(rest).eq("user_id", userId);
            upErr = retry.error;
          } else {
            upErr = null;
          }
        }
        if (upErr) console.warn("[mp-webhook] fiscal-persist-error", upErr);
        else console.log("[mp-webhook] fiscal-data-saved-from-checkout", { userId, fields: Object.keys(update) });
      }

    } catch (e) {
      console.warn("[mp-webhook] fiscal-persist-failed", e);
    }

    if (productType === "club") {
      const periodDays = Number(metadata.access_period_days) || 365;
      const vipPaymentId = await grantClubAccess(supabase, userId, payment, String(paymentId), periodDays);

      await recordPurchase(supabase, {
        trackingReference: externalRef,
        userId,
        productId: null,
        productName: periodDays >= 365 ? "Clube dos Drinkeros · Anual" : "Clube dos Drinkeros · Mensal",
        productType: "club",
        amountPaid: Number(payment?.transaction_amount || 0),
        currency: String(payment?.currency_id || "BRL").toUpperCase(),
        status: "approved",
        transactionId: String(paymentId),
        niboOrderId: vipPaymentId ? `vip:${vipPaymentId}` : null,
        metadata: { period_days: periodDays, payment_method: payment?.payment_method_id === "pix" ? "pix" : "card", ...(metadata.guest_checkout_id ? {guest_checkout_id:metadata.guest_checkout_id}: {}) },
        buyerEmail: payerEmail,
        buyerName: payerName,
        userWasCreated: resolved.wasCreated,
      });

      return new Response(JSON.stringify({ ok: true, granted: true, club: true, period_days: periodDays }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { table, fk } = ACCESS_TABLE_MAP[productType];
    let accessRow: { id: string } | null = null;
    let insertErr: any = null;
    if (productType === "combo") {
      // Concessão/renovação idempotente: insere cursos/módulos ausentes, renova vencidos, preserva ativos e renova o combo.
      const { data: comboRowId, error } = await supabase.rpc("grant_combo_access", {
        _user_id: userId,
        _combo_id: productId,
        _payment_id: String(paymentId),
        _amount: Number(payment?.transaction_amount || 0),
        _currency: String(payment?.currency_id || "BRL").toUpperCase(),
        _source: "mercadopago",
      });
      insertErr = error;
      accessRow = comboRowId ? { id: String(comboRowId) } : null;
    } else {
    const res = await supabase.from(table).upsert({
      user_id: userId,
      [fk]: productId,
      source: "mercadopago",
      mercadopago_payment_id: String(paymentId),
      amount: Number(payment?.transaction_amount || 0),
      currency: String(payment?.currency_id || "BRL").toUpperCase(),
      purchased_at: new Date().toISOString(),
    }, { onConflict: `user_id,${fk}` }).select("id").maybeSingle();
    accessRow = res.data as any; insertErr = res.error;
    }

    if (insertErr) {
      console.error("[mp-webhook] failed to grant access:", insertErr);
      await logPurchaseResolutionFailure(supabase, {
        gateway: "mercado_pago",
        transactionId: String(paymentId),
        payerEmail,
        payerName,
        productType,
        productId,
        errorMessage: `grant_access_failed: ${insertErr.message}`,
        rawPayload: { externalRef, metadata },
      });
      throw insertErr;
    }

    // Busca nome real do produto p/ Meta Pixel
    const productTableMap: Record<string, string> = {
      course: "courses", ebook: "ebooks", combo: "combos", package: "packages",
    };
    const { data: prodRow } = await supabase
      .from(productTableMap[productType])
      .select("name").eq("id", productId).maybeSingle();

    await recordPurchase(supabase, {
      trackingReference: externalRef,
      userId,
      productId,
      productName: (prodRow as any)?.name || productType,
      productType,
      amountPaid: Number(payment?.transaction_amount || 0),
      currency: String(payment?.currency_id || "BRL").toUpperCase(),
      status: "approved",
      transactionId: String(paymentId),
      niboOrderId: accessRow?.id ? `${productType}:${accessRow.id}` : null,
      metadata: {
        payment_method: payment?.payment_method_id === "pix" ? "pix" : "card",
        ...randPaymentAttribution(productType, metadata.product_slug, metadata, true),
      },
      buyerEmail: payerEmail,
      buyerName: payerName,
      userWasCreated: resolved.wasCreated,
    });

    console.log("[mp-webhook] access granted:", { userId, productType, productId, paymentId });

    // Oferta pós-compra (upsell RAND): marca como paga para as métricas (idempotente).
    const upsellOfferId = String((metadata as any)?.upsell_offer_id || "");
    if (/^[0-9a-f-]{36}$/i.test(upsellOfferId)) {
      await supabase.from("post_purchase_offers").update({
        status: "paid",
        paid_at: new Date().toISOString(),
        amount: Number(payment?.transaction_amount || 0),
        upsell_payment_id: String(paymentId),
        updated_at: new Date().toISOString(),
      }).eq("id", upsellOfferId).neq("status", "paid");
      await supabase.rpc("ppo_mark_event", { _offer_id: upsellOfferId, _event: "paid" });
      // Renovação completa do combo já feita por grant_combo_access acima.
    }

    return new Response(JSON.stringify({ ok: true, granted: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[mp-webhook]", err);
    // Sempre 200 para MP não reenviar infinito; já registramos no DB
    return new Response(
      JSON.stringify({ ok: false, error: (err as Error).message }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
