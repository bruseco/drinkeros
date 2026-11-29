-- Immutable paid statements and the last recognized balance of each MP payment.
CREATE TABLE public.tom_closing_state (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  revision bigint NOT NULL DEFAULT 0
);
INSERT INTO public.tom_closing_state(id) VALUES (true);

CREATE TABLE public.tom_financial_closings (
  month date PRIMARY KEY CHECK (extract(day FROM month) = 1),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','paid','carried')),
  draft_id uuid NOT NULL DEFAULT gen_random_uuid(),
  base_revision bigint NOT NULL,
  report jsonb NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  paid_by uuid REFERENCES auth.users(id),
  carried_to date REFERENCES public.tom_financial_closings(month),
  CHECK ((status='paid') = (paid_at IS NOT NULL AND paid_by IS NOT NULL)),
  CHECK ((status='carried') = (carried_to IS NOT NULL))
);

CREATE TABLE public.tom_recognized_payments (
  allocation jsonb,
  payment_id text PRIMARY KEY,
  month text NOT NULL,
  net_cents bigint NOT NULL,
  refund_cents bigint NOT NULL,
  tax_cents bigint NOT NULL
);

ALTER TABLE public.tom_closing_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tom_financial_closings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tom_recognized_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins read Tom statements" ON public.tom_financial_closings
  FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'super_admin'));
GRANT SELECT ON public.tom_financial_closings TO authenticated;
GRANT ALL ON public.tom_closing_state, public.tom_financial_closings, public.tom_recognized_payments TO service_role;
REVOKE ALL ON public.tom_closing_state, public.tom_recognized_payments FROM anon, authenticated;

-- Called only by the server after a complete gateway sync. The revision guards
-- against a statement being paid while another administrator is refreshing.
CREATE FUNCTION public.prepare_tom_closing(p_month date, p_report jsonb, p_revision bigint)
RETURNS public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_revision bigint; v_result public.tom_financial_closings;
BEGIN
  PERFORM pg_advisory_xact_lock(611291200);
  SELECT revision INTO v_revision FROM public.tom_closing_state WHERE id=true;
  IF v_revision <> p_revision THEN RAISE EXCEPTION 'Outro fechamento foi acertado. Atualize os dados.'; END IF;
  IF extract(day FROM p_month) <> 1 OR (p_report->>'month') IS DISTINCT FROM to_char(p_month,'YYYY-MM') THEN
    RAISE EXCEPTION 'Período inválido.';
  END IF;
  IF EXISTS(SELECT 1 FROM public.tom_financial_closings WHERE month=p_month AND status<>'draft') THEN
    RAISE EXCEPTION 'Este fechamento já foi acertado.';
  END IF;
  INSERT INTO public.tom_financial_closings(month,base_revision,report)
    VALUES(p_month,p_revision,p_report)
  ON CONFLICT(month) DO UPDATE SET report=excluded.report,base_revision=excluded.base_revision,
    draft_id=gen_random_uuid(),synced_at=now()
  RETURNING * INTO v_result;
  RETURN v_result;
END $$;
REVOKE ALL ON FUNCTION public.prepare_tom_closing(date,jsonb,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_tom_closing(date,jsonb,bigint) TO service_role;

CREATE FUNCTION public.mark_tom_closing_paid(p_month date,p_draft_id uuid)
RETURNS public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.tom_financial_closings; v_revision bigint; v_line jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
  PERFORM pg_advisory_xact_lock(611291200);
  SELECT * INTO v_row FROM public.tom_financial_closings WHERE month=p_month FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Atualize o demonstrativo antes de acertar.'; END IF;
  -- Double clicks and retries do not recognize the same money twice.
  IF v_row.status<>'draft' THEN RETURN v_row; END IF;
  IF (now() AT TIME ZONE 'America/Sao_Paulo')::date < (p_month + interval '1 month 4 days')::date THEN
    RAISE EXCEPTION 'O fechamento fica disponível no dia 5 do mês seguinte.';
  END IF;
  IF p_draft_id IS NULL OR v_row.draft_id <> p_draft_id OR v_row.synced_at < now()-interval '10 minutes' THEN
    RAISE EXCEPTION 'O demonstrativo mudou ou está desatualizado. Consulte o Mercado Pago novamente.';
  END IF;
  SELECT revision INTO v_revision FROM public.tom_closing_state WHERE id=true;
  IF v_row.base_revision <> v_revision THEN RAISE EXCEPTION 'Outro fechamento foi acertado. Atualize os dados.'; END IF;
  IF EXISTS(SELECT 1 FROM public.tom_financial_closings WHERE month>p_month AND status='paid') THEN
    RAISE EXCEPTION 'Já existe um mês posterior acertado. Confira a sequência dos fechamentos.';
  END IF;
  IF (v_row.report->>'net_cents')::bigint < 0 THEN
    RAISE EXCEPTION 'Saldo negativo: mantenha pendente e compense no próximo fechamento.';
  END IF;
  FOR v_line IN SELECT value FROM jsonb_array_elements(v_row.report->'lines') LOOP
    INSERT INTO public.tom_recognized_payments(payment_id,month,net_cents,refund_cents,tax_cents,allocation)
    VALUES(v_line->>'payment_id',v_line->>'original_month',(v_line->>'net_cents')::bigint,
      (v_line->>'refund_cents')::bigint,(v_line->>'tax_cents')::bigint,v_line->'allocation')
    ON CONFLICT(payment_id) DO UPDATE SET net_cents=excluded.net_cents,
      refund_cents=excluded.refund_cents,tax_cents=excluded.tax_cents,allocation=excluded.allocation;
  END LOOP;
  UPDATE public.tom_closing_state SET revision=revision+1 WHERE id=true;
  UPDATE public.tom_financial_closings SET status='carried',carried_to=p_month
    WHERE status='draft' AND month<p_month AND to_char(month,'YYYY-MM') IN
      (SELECT jsonb_array_elements_text(v_row.report->'carry_months'));
  UPDATE public.tom_financial_closings SET status='paid',paid_at=now(),paid_by=auth.uid()
    WHERE month=p_month RETURNING * INTO v_row;
  RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION public.mark_tom_closing_paid(date,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.mark_tom_closing_paid(date,uuid) TO authenticated;

-- Explicit attestation of a transfer already completed outside the system.
-- Keeps the original report/sync timestamp; never moves money or refreshes fees.
CREATE FUNCTION public.record_tom_closing_settled(p_month date,p_draft_id uuid,p_tom_cents bigint)
RETURNS public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.tom_financial_closings; v_revision bigint; v_line jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
  PERFORM pg_advisory_xact_lock(611291200);
  SELECT * INTO v_row FROM public.tom_financial_closings WHERE month=p_month FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Atualize o demonstrativo antes de acertar.'; END IF;
  -- Double clicks and retries do not recognize the same money twice.
  IF v_row.status<>'draft' THEN RETURN v_row; END IF;
  IF (now() AT TIME ZONE 'America/Sao_Paulo')::date < (p_month + interval '1 month 4 days')::date THEN
    RAISE EXCEPTION 'O fechamento fica disponível no dia 5 do mês seguinte.';
  END IF;
  IF p_draft_id IS NULL OR v_row.draft_id <> p_draft_id THEN
    RAISE EXCEPTION 'O demonstrativo mudou. Abra novamente antes de confirmar o acerto já realizado.';
  END IF;
  IF p_tom_cents IS NULL OR p_tom_cents IS DISTINCT FROM (v_row.report->>'tom_cents')::bigint THEN
    RAISE EXCEPTION 'O valor confirmado difere do demonstrativo salvo.';
  END IF;
  SELECT revision INTO v_revision FROM public.tom_closing_state WHERE id=true;
  IF v_row.base_revision <> v_revision THEN RAISE EXCEPTION 'Outro fechamento foi acertado. Atualize os dados.'; END IF;
  IF EXISTS(SELECT 1 FROM public.tom_financial_closings WHERE month>p_month AND status='paid') THEN
    RAISE EXCEPTION 'Já existe um mês posterior acertado. Confira a sequência dos fechamentos.';
  END IF;
  IF (v_row.report->>'net_cents')::bigint < 0 THEN
    RAISE EXCEPTION 'Saldo negativo: mantenha pendente e compense no próximo fechamento.';
  END IF;
  FOR v_line IN SELECT value FROM jsonb_array_elements(v_row.report->'lines') LOOP
    INSERT INTO public.tom_recognized_payments(payment_id,month,net_cents,refund_cents,tax_cents,allocation)
    VALUES(v_line->>'payment_id',v_line->>'original_month',(v_line->>'net_cents')::bigint,
      (v_line->>'refund_cents')::bigint,(v_line->>'tax_cents')::bigint,v_line->'allocation')
    ON CONFLICT(payment_id) DO UPDATE SET net_cents=excluded.net_cents,
      refund_cents=excluded.refund_cents,tax_cents=excluded.tax_cents,allocation=excluded.allocation;
  END LOOP;
  UPDATE public.tom_closing_state SET revision=revision+1 WHERE id=true;
  UPDATE public.tom_financial_closings SET status='carried',carried_to=p_month
    WHERE status='draft' AND month<p_month AND to_char(month,'YYYY-MM') IN
      (SELECT jsonb_array_elements_text(v_row.report->'carry_months'));
  UPDATE public.tom_financial_closings SET status='paid',paid_at=now(),paid_by=auth.uid()
    WHERE month=p_month RETURNING * INTO v_row;
  RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION public.record_tom_closing_settled(date,uuid,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_tom_closing_settled(date,uuid,bigint) TO authenticated;

-- Manual monthly costs; no gateway, payout, invoice or tracking side effects.
CREATE TABLE public.tom_closing_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL CHECK (extract(day FROM month)=1),
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 160),
  amount_cents bigint NOT NULL CHECK (amount_cents>0 AND amount_cents<=9007199254740991),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  recognized_in date REFERENCES public.tom_financial_closings(month)
);
CREATE INDEX tom_closing_costs_month ON public.tom_closing_costs(month);
ALTER TABLE public.tom_closing_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admins read Tom costs" ON public.tom_closing_costs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'super_admin'));
GRANT SELECT ON public.tom_closing_costs TO authenticated;
GRANT ALL ON public.tom_closing_costs TO service_role;
REVOKE ALL ON public.tom_closing_costs FROM anon;

CREATE FUNCTION public.tom_report_with_costs(p_month date,p_report jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_costs jsonb; v_total bigint; v_before bigint; v_net bigint; v_tom bigint;
BEGIN
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'description',description,
    'amount_cents',amount_cents,'month',to_char(month,'YYYY-MM'),'carried',month<p_month)
    ORDER BY month,created_at,id),'[]'::jsonb),coalesce(sum(amount_cents),0)
  INTO v_costs,v_total FROM public.tom_closing_costs
  WHERE deleted_at IS NULL AND recognized_in IS NULL AND (month=p_month OR
    (month<p_month AND to_char(month,'YYYY-MM') IN
      (SELECT jsonb_array_elements_text(coalesce(p_report->'carry_months','[]'::jsonb)))));
  v_before:=coalesce((p_report->>'net_before_costs_cents')::bigint,(p_report->>'net_cents')::bigint);
  IF v_before IS NULL OR v_total>9007199254740991 THEN RAISE EXCEPTION 'Valores de custo inválidos.'; END IF;
  v_net:=v_before-v_total;
  v_tom:=floor(v_net::numeric*15/100+0.5)::bigint;
  RETURN p_report || jsonb_build_object('extra_costs',v_costs,'extra_costs_cents',v_total,
    'net_before_costs_cents',v_before,'net_cents',v_net,'tom_cents',v_tom,'drinkeros_cents',v_net-v_tom);
END $$;
REVOKE ALL ON FUNCTION public.tom_report_with_costs(date,jsonb) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.prepare_tom_closing(p_month date,p_report jsonb,p_revision bigint)
RETURNS public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_revision bigint; v_result public.tom_financial_closings;
BEGIN
  PERFORM pg_advisory_xact_lock(611291200);
  SELECT revision INTO v_revision FROM public.tom_closing_state WHERE id=true;
  IF v_revision<>p_revision THEN RAISE EXCEPTION 'Outro fechamento ou custo foi alterado. Atualize os dados.'; END IF;
  IF extract(day FROM p_month)<>1 OR (p_report->>'month') IS DISTINCT FROM to_char(p_month,'YYYY-MM') THEN
    RAISE EXCEPTION 'Período inválido.';
  END IF;
  IF EXISTS(SELECT 1 FROM public.tom_financial_closings WHERE month=p_month AND status<>'draft') THEN
    RAISE EXCEPTION 'Este fechamento já foi acertado.';
  END IF;
  -- Gateway reports are before manual costs; ignore any client-derived cost fields.
  p_report:=public.tom_report_with_costs(p_month,p_report-'net_before_costs_cents'-'extra_costs'-'extra_costs_cents');
  INSERT INTO public.tom_financial_closings(month,base_revision,report)
    VALUES(p_month,p_revision,p_report)
  ON CONFLICT(month) DO UPDATE SET report=excluded.report,base_revision=excluded.base_revision,
    draft_id=gen_random_uuid(),synced_at=now()
  RETURNING * INTO v_result;
  RETURN v_result;
END $$;

CREATE FUNCTION public.save_tom_closing_cost(p_month date,p_description text,p_amount_cents bigint,
  p_cost_id uuid DEFAULT NULL,p_remove boolean DEFAULT false)
RETURNS public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.tom_financial_closings; v_revision bigint;
BEGIN
  IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
  PERFORM pg_advisory_xact_lock(611291200);
  SELECT * INTO v_row FROM public.tom_financial_closings WHERE month=p_month FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Atualize o demonstrativo antes de adicionar custos.'; END IF;
  IF v_row.status<>'draft' THEN RAISE EXCEPTION 'Fechamento acertado ou compensado não pode ser alterado.'; END IF;
  SELECT revision INTO v_revision FROM public.tom_closing_state WHERE id=true;
  IF v_row.base_revision<>v_revision THEN RAISE EXCEPTION 'Outro fechamento ou custo mudou. Atualize o demonstrativo.'; END IF;
  IF p_remove THEN
    UPDATE public.tom_closing_costs SET deleted_at=now()
      WHERE id=p_cost_id AND month=p_month AND deleted_at IS NULL AND recognized_in IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Custo não encontrado ou já reconhecido.'; END IF;
  ELSE
    IF p_description IS NULL OR length(trim(p_description)) NOT BETWEEN 1 AND 160 OR
      p_amount_cents IS NULL OR p_amount_cents<=0 OR p_amount_cents>9007199254740991 THEN
      RAISE EXCEPTION 'Informe a descrição e um valor positivo para o custo.';
    END IF;
    IF p_cost_id IS NOT NULL THEN RAISE EXCEPTION 'Remova a linha incorreta e adicione o custo novamente.'; END IF;
    INSERT INTO public.tom_closing_costs(month,description,amount_cents,created_by)
      VALUES(p_month,trim(p_description),p_amount_cents,auth.uid());
  END IF;
  UPDATE public.tom_closing_state SET revision=revision+1 WHERE id=true RETURNING revision INTO v_revision;
  UPDATE public.tom_financial_closings SET
    report=public.tom_report_with_costs(p_month,report),base_revision=v_revision,draft_id=gen_random_uuid()
    WHERE month=p_month RETURNING * INTO v_row;
  -- Do not change synced_at: a cost edit is not a new gateway reconciliation.
  RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION public.save_tom_closing_cost(date,text,bigint,uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_tom_closing_cost(date,text,bigint,uuid,boolean) TO authenticated;

CREATE FUNCTION public.recognize_tom_closing_costs()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_cost jsonb;
BEGIN
  IF NEW.status='paid' AND OLD.status='draft' THEN
    FOR v_cost IN SELECT value FROM jsonb_array_elements(coalesce(NEW.report->'extra_costs','[]'::jsonb)) LOOP
      UPDATE public.tom_closing_costs SET recognized_in=NEW.month
      WHERE id=(v_cost->>'id')::uuid AND deleted_at IS NULL AND recognized_in IS NULL
        AND amount_cents=(v_cost->>'amount_cents')::bigint
        AND description=v_cost->>'description' AND to_char(month,'YYYY-MM')=v_cost->>'month';
      IF NOT FOUND THEN RAISE EXCEPTION 'Os custos mudaram. Atualize o demonstrativo antes do acerto.'; END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.recognize_tom_closing_costs() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER recognize_tom_closing_costs AFTER UPDATE OF status ON public.tom_financial_closings
  FOR EACH ROW EXECUTE FUNCTION public.recognize_tom_closing_costs();

-- Supabase may apply default table grants on creation. Costs are writable only
-- through the validated superadmin RPC, even when those default grants exist.
REVOKE ALL ON public.tom_closing_costs FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tom_closing_costs TO authenticated;
GRANT ALL ON public.tom_closing_costs TO service_role;

REVOKE ALL ON public.tom_closing_state,public.tom_recognized_payments,public.tom_financial_closings FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tom_financial_closings TO authenticated;
GRANT ALL ON public.tom_closing_state,public.tom_recognized_payments,public.tom_financial_closings TO service_role;
