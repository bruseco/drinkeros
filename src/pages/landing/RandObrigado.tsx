import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { initMercadoPago } from "@mercadopago/sdk-react";
import { Helmet } from 'react-helmet-async';
import RandEmailBusinessOffer, { EmailOfferCountdown } from '@/components/landing/RandEmailBusinessOffer';
import StablePaymentBrick from '@/components/checkout/StablePaymentBrick';
import { metaCheckoutTracking } from '@/lib/metaAttribution';
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import drinkerosLogo from "@/assets/logotipo-drinkeros.png";
import SeoHead from "@/components/SeoHead";
import { trackInitiateCheckout } from "@/lib/metaPixel";
import { mpRejectionMessage } from "@/lib/mpErrors";
import { PixDisplay } from "@/pages/Checkout";
import RandObrigadoDemo, { RandUpsellExperience } from "@/components/landing/RandObrigadoDemo";

interface OfferState {
  status: string;
  expired: boolean;
  already_owned: boolean;
  is_guest: boolean;
  source_payment_id: string;
  email: string;
  first_name: string | null;
  product: { id: string; name: string; slug: string; cover_image_url: string | null };
  price: number;
  watched_seconds?: number;
  revealed_at?: string | null;
  offer_deadline_at?: string | null;
  server_now?: string;
}

type Stage = "loading" | "offer" | "paying" | "pix" | "done" | "unavailable";

let mpReady = false;
const brl = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;

export default function RandObrigado({ emailOffer = false }: { emailOffer?: boolean }) {
  const [params] = useSearchParams();
  const isDemo = !emailOffer && params.get("demo") === "1";
  const forceDemoReveal = isDemo && params.get("reveal") === "1";
  const ref = params.get("ref") || "";
  const navigate = useNavigate();
  const [state, setState] = useState<OfferState | null>(() => isDemo ? ({
    status: "eligible",
    expired: false,
    already_owned: false,
    is_guest: true,
    source_payment_id: "",
    email: "",
    first_name: null,
    product: {
      id: "",
      name: "Drinkeros Xperience + Workshop Além dos Clássicos",
      slug: "xperience-workshop-upsell",
      cover_image_url: null,
    },
    price: 97,
  }) : null);
  const [stage, setStage] = useState<Stage>(isDemo ? "offer" : "loading");
  const [pix, setPix] = useState<any>(null);
  const [brickReady, setBrickReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const purchaseFired = useRef(false);
  const clockOffsetRef = useRef(0);
  const [busy, setBusy] = useState(false);

  const call = (body: Record<string, unknown>) =>
    supabase.functions.invoke("rand-upsell", { body: { ref, ...body } });

  useEffect(() => {
    if (isDemo) return;
    supabase.auth.getSession().then(({ data }) => setHasSession(!!data.session));
    (async () => {
      const { data, error } = await call({ action: "get" });
      if (error || !data || data.error) { setStage("unavailable"); return; }
      const s = data as OfferState;
      if (s.server_now) clockOffsetRef.current = new Date(s.server_now).getTime() - Date.now();
      setState(s);
      try { sessionStorage.setItem("purchase-account-email", s.email); } catch { /* ignore */ }
      if (s.status === "paid") setStage("done");
      else if (s.expired || s.already_owned || s.status === "declined") setStage("unavailable");
      else { setStage("offer"); void call({ action: "track", event: "view" }); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo, ref, emailOffer]);

  // Brick do Mercado Pago (segundo checkout, token novo)
  useEffect(() => {
    if (isDemo) return;
    if (stage !== "paying" || mpReady) { if (mpReady) setBrickReady(true); return; }
    supabase.functions.invoke("get-mp-public-key").then(({ data }) => {
      if (data?.publicKey) { initMercadoPago(data.publicKey, { locale: "pt-BR" }); mpReady = true; setBrickReady(true); }
    });
  }, [isDemo, stage]);

  // Polling do Pix
  useEffect(() => {
    if (isDemo) return;
    if (stage !== "pix") return;
    const t = setInterval(async () => {
      const { data } = await call({ action: "status" });
      if (data?.status === "paid") { clearInterval(t); onPaid(); }
    }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo, stage]);

  const onPaid = () => {
    setStage("done");
    if (!emailOffer && !purchaseFired.current && hasSession) {
      purchaseFired.current = true;
      import("@/lib/firePurchaseFromBackend").then((m) => m.firePurchaseFromBackend({ source: "rand-upsell" }));
    }
  };

  const finish = () => {
    if (!state) { navigate("/app"); return; }
    if (hasSession) navigate("/app", { replace: true });
    else navigate(`/criar-conta?pid=${encodeURIComponent(state.source_payment_id)}`, { replace: true });
  };

  const showDemoNotice = () => toast.info("Modo de demonstração", {
    description: "Nenhuma cobrança ou alteração de acesso será realizada.",
  });
  const accept = () => {
    if (isDemo) { showDemoNotice(); return; }
    void call({ action: "track", event: "accept" });
    setStage("paying");
  };
  const decline = async () => {
    if (isDemo) { showDemoNotice(); return; }
    await call({ action: "track", event: "decline" });
    finish();
  };

  const onSubmit = async (formData: any) => {
    if (emailOffer && (!state?.offer_deadline_at || new Date(state.offer_deadline_at).getTime() - clockOffsetRef.current <= Date.now())) { setStage('unavailable'); return; }
    const { data, error } = await call({ action: "pay", formData, meta_tracking: metaCheckoutTracking() });
    let msg = data?.error;
    if (error) {
      try { const b = await (error as any).context?.json?.(); msg = b?.error; } catch { /* ignore */ }
    }
    if (msg || error) { toast.error("Não foi possível pagar", { description: msg || "Tente novamente." }); return; }
    if (!emailOffer) trackInitiateCheckout({
      amount: data.amount, currency: data.currency, product_name: data.product_name,
      product_type: "product", product_id: data.product_id, preference_id: String(data.id), id: data.id,
    });
    if (data.pix) { setPix(data.pix); setStage("pix"); }
    else if (data.status === "approved") { toast.success("Pagamento aprovado!"); onPaid(); }
    else if (data.status === "in_process" || data.status === "pending") toast.info("Pagamento em análise. Avisaremos por e-mail.");
    else toast.error("Pagamento recusado", { description: mpRejectionMessage(data.status_detail) });
  };

  const applyState = (s: OfferState) => {
    if (s.server_now) clockOffsetRef.current = new Date(s.server_now).getTime() - Date.now();
    setState(s);
  };

  const requestReveal = async (tries = 0): Promise<void> => {
    const { data, error } = await call({ action: "reveal" });
    if (!error && data && !data.error) { applyState(data as OfferState); return; }
    // Servidor ainda não confirmou o tempo assistido: tenta de novo (sem reiniciar prazo).
    if (tries < 20) setTimeout(() => { void requestReveal(tries + 1); }, 6000);
  };

  const deadlineMs = state?.offer_deadline_at
    ? new Date(state.offer_deadline_at).getTime() - clockOffsetRef.current
    : null;

  const acceptReal = async () => {
    if (busy) return;
    if (deadlineMs !== null && deadlineMs <= Date.now()) return;
    setBusy(true);
    const { data, error } = await call({ action: "track", event: "accept" });
    setBusy(false);
    if (error || data?.error) { toast.error("Esta condição não está mais disponível."); return; }
    setStage("paying");
  };

  const expireEmailOffer = useCallback(() => setStage('unavailable'), []);

  const continueLabel = hasSession ? "Ir para meus cursos" : "Criar minha senha e acessar";

  if (isDemo) {
    return (
      <>
        <SeoHead title="Demonstração pós-compra RAND | Drinkeros" description="Prévia segura do pós-compra RAND." path="/rand/obrigado" />
        <RandObrigadoDemo forceReveal={forceDemoReveal} />
      </>
    );
  }

  if (!emailOffer && stage === "offer" && state) {
    return (
      <>
        <SeoHead title="Compra confirmada | Drinkeros" description="Sua compra do RAND está garantida." path="/rand/obrigado" />
        <RandUpsellExperience
          mode="real"
          initialWatched={Number(state.watched_seconds) || 0}
          revealed={!!state.revealed_at}
          deadlineMs={deadlineMs}
          busy={busy}
          onProgress={(w) => { void call({ action: "progress", watched: w }); }}
          onMilestone={(k) => { void call({ action: "track", event: k }); }}
          onRevealReached={() => { void requestReveal(); }}
          onAccept={() => { void acceptReal(); }}
          onDecline={() => { void decline(); }}
          onContinue={finish}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white pb-[env(safe-area-inset-bottom)]">
      <SeoHead title="Compra confirmada | Drinkeros" description="Sua compra do RAND está garantida." path="/rand/obrigado" />
      {emailOffer && <><SeoHead title="Sua oferta exclusiva do Pacote Business | Drinkeros" description="Condição exclusiva para compradores do RAND." path="/rand/oferta-business" noIndex /><Helmet><meta name="referrer" content="no-referrer" /><meta name="robots" content="noindex, nofollow" /></Helmet>
        {deadlineMs !== null && ['offer', 'paying'].includes(stage) && <div className="sticky top-0 z-30"><EmailOfferCountdown deadlineMs={deadlineMs} onExpire={expireEmailOffer} /></div>}
      </>}
      <header className="border-b border-white/10 pt-[env(safe-area-inset-top)]">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-center">
          <img src={drinkerosLogo} alt="Drinkeros" className="h-7 w-auto opacity-90" />
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-6 space-y-5">
        {isDemo && (
          <div role="status" className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-center text-sm font-medium text-primary">
            Modo de demonstração — nenhuma cobrança será realizada
          </div>
        )}

        <div className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/10 p-4">
          <CheckCircle2 className="w-7 h-7 text-green-500 shrink-0" />
          <div>
            <p className="font-semibold">{emailOffer && !state ? "Oferta exclusiva do Pacote Business" : `Compra do RAND garantida${state?.first_name ? `, ${state.first_name}` : ""}!`}</p>
            <p className="text-sm text-white/70">{emailOffer && !state ? "Acesse pelo convite vinculado à sua compra." : "Seu acesso aos clássicos já está liberado."}</p>
          </div>
        </div>

        {stage === "loading" && (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        )}

        {emailOffer && stage === 'offer' && state && <RandEmailBusinessOffer price={state.price} busy={busy} onAccept={() => void acceptReal()} onContinue={finish} />}

        {stage === "paying" && state && (
          <section className="space-y-3">
            <p className="text-sm text-white/70">
              {state.product.name} · <strong className="text-white">{brl(state.price)}</strong>
            </p>
            <div className="bg-white rounded-xl overflow-hidden p-2 text-black">
              {brickReady ? (
                <StablePaymentBrick amount={state.price} payerEmail={state.email} isClub={false} clubMethod="card"
                  onSubmit={async ({ formData }) => { await onSubmit(formData); }} />
              ) : (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" /></div>
              )}
            </div>
            <p className="flex items-center gap-2 text-xs text-white/50">
              <ShieldCheck className="w-4 h-4 text-green-500" /> Por segurança, os dados do cartão são pedidos novamente e não ficam salvos conosco.
            </p>
            <button type="button" onClick={decline} className="w-full text-center text-sm text-white/50 underline underline-offset-4 py-2">
              Desistir e continuar para o meu acesso
            </button>
          </section>
        )}

        {stage === "pix" && pix && state && (
          <PixDisplay pix={pix} amount={state.price} onBack={() => { setPix(null); setStage("paying"); }} />
        )}

        {stage === "done" && (
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
            <p className="font-semibold">Pacote Business garantido!</p>
            <p className="text-sm text-white/70">Os quatro cursos serão liberados na sua conta.</p>
            <Button size="lg" className="w-full h-12" onClick={finish}>{continueLabel}</Button>
          </section>
        )}

        {stage === "unavailable" && (
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center space-y-3">
            <p className="text-sm text-white/70">{emailOffer ? (state ? "Esta oferta exclusiva não está mais disponível. Seu acesso ao RAND continua garantido." : "Abra a oferta pelo link do e-mail de compra ou pelo banner na sua conta.") : "Tudo pronto. Seu acesso ao RAND está garantido."}</p>
            <Button size="lg" className="w-full h-12" onClick={finish}>{continueLabel}</Button>
          </section>
        )}
      </main>
    </div>
  );
}
