-- Separate unpaid months. Preserve paid statements and all gateway snapshots.
CREATE FUNCTION public.tom_monthly_report(p_report jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE lines jsonb; gross bigint; refunds bigint; pix bigint; card bigint; tax bigint; adjustments bigint; net bigint; share bigint;
BEGIN
 SELECT coalesce(jsonb_agg(value),'[]'::jsonb) INTO lines FROM jsonb_array_elements(p_report->'lines')
 WHERE NOT coalesce((value->>'carried')::boolean,false);
 SELECT coalesce(sum((l->>'gross_cents')::bigint) FILTER(WHERE NOT coalesce((l->>'adjustment')::boolean,false)),0),
 coalesce(sum((l->>'refund_cents')::bigint) FILTER(WHERE NOT coalesce((l->>'adjustment')::boolean,false)),0),
 coalesce(sum((l->>'fee_cents')::bigint) FILTER(WHERE NOT coalesce((l->>'adjustment')::boolean,false) AND l->>'method'='pix'),0),
 coalesce(sum((l->>'fee_cents')::bigint) FILTER(WHERE NOT coalesce((l->>'adjustment')::boolean,false) AND l->>'method'='card'),0),
 coalesce(sum((l->>'tax_cents')::bigint) FILTER(WHERE NOT coalesce((l->>'adjustment')::boolean,false)),0),
 coalesce(sum((l->>'delta_cents')::bigint) FILTER(WHERE coalesce((l->>'adjustment')::boolean,false)),0),
 coalesce(sum((l->>'delta_cents')::bigint),0)
 INTO gross,refunds,pix,card,tax,adjustments,net FROM jsonb_array_elements(lines) l;
 share:=floor(net::numeric*15/100+0.5);
 RETURN (p_report-'net_before_costs_cents'-'extra_costs'-'extra_costs_cents') || jsonb_build_object(
 'monthly',true,'lines',lines,'carry_months','[]'::jsonb,'gross_cents',gross,'refund_cents',refunds,'tax_base_cents',gross-refunds,
 'pix_fee_cents',pix,'card_fee_cents',card,'tax_cents',tax,'adjustments_cents',adjustments,'net_cents',net,'tom_cents',share,'drinkeros_cents',net-share,
 'sales_count',(SELECT count(*) FROM jsonb_array_elements(lines) l WHERE NOT coalesce((l->>'adjustment')::boolean,false) AND (l->>'gross_cents')::bigint>(l->>'refund_cents')::bigint),
 'refund_count',(SELECT count(*) FROM jsonb_array_elements(lines) l WHERE NOT coalesce((l->>'adjustment')::boolean,false) AND (l->>'refund_cents')::bigint>0));
END;$$;
REVOKE ALL ON FUNCTION public.tom_monthly_report(jsonb) FROM PUBLIC,anon,authenticated;

-- Convert only draft statements, without claiming a new gateway reconciliation.
DO $$ DECLARE revision_now bigint; BEGIN
 PERFORM pg_advisory_xact_lock(611291200);
 UPDATE public.tom_closing_state SET revision=revision+1 WHERE id=true RETURNING revision INTO revision_now;
 UPDATE public.tom_financial_closings SET report=public.tom_report_with_costs(month,public.tom_monthly_report(report)),
 draft_id=gen_random_uuid(),base_revision=revision_now WHERE status='draft';
END;$$;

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
  p_report:=public.tom_report_with_costs(p_month,public.tom_monthly_report(p_report));
  INSERT INTO public.tom_financial_closings(month,base_revision,report)
    VALUES(p_month,p_revision,p_report)
  ON CONFLICT(month) DO UPDATE SET report=excluded.report,base_revision=excluded.base_revision,
    draft_id=gen_random_uuid(),synced_at=now()
  RETURNING * INTO v_result;
  RETURN v_result;
END $$;


CREATE FUNCTION public.settle_tom_closing_months(p_items jsonb)
RETURNS SETOF public.tom_financial_closings LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE item jsonb; row_data public.tom_financial_closings; line jsonb; current_revision bigint; changed boolean:=false;
BEGIN
 IF NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
 IF jsonb_typeof(p_items)<>'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'Selecione os meses para confirmar.'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(p_items))<>(SELECT count(DISTINCT value->>'month') FROM jsonb_array_elements(p_items)) THEN RAISE EXCEPTION 'Mês repetido na seleção.'; END IF;
 PERFORM pg_advisory_xact_lock(611291200);
 SELECT revision INTO current_revision FROM public.tom_closing_state WHERE id=true;
 -- Validate every month first: any mismatch rolls back the entire selection.
 FOR item IN SELECT value FROM jsonb_array_elements(p_items) ORDER BY value->>'month' LOOP
  SELECT * INTO row_data FROM public.tom_financial_closings WHERE month=(item->>'month')::date FOR UPDATE;
  IF NOT FOUND OR row_data.status='carried' OR row_data.draft_id IS DISTINCT FROM (item->>'draft_id')::uuid
   OR (row_data.report->>'tom_cents')::bigint IS DISTINCT FROM (item->>'tom_cents')::bigint THEN
   RAISE EXCEPTION 'Um demonstrativo mudou. Confira os meses e os valores novamente.';
  END IF;
  IF row_data.status='paid' THEN CONTINUE; END IF;
  IF row_data.base_revision<>current_revision THEN RAISE EXCEPTION 'Outro fechamento mudou. Atualize o demonstrativo antes de confirmar.'; END IF;
  IF (row_data.report->>'monthly')::boolean IS DISTINCT FROM true THEN RAISE EXCEPTION 'Atualize este demonstrativo para o modelo mensal.'; END IF;
  IF (now() AT TIME ZONE 'America/Sao_Paulo')::date < (row_data.month+interval '1 month 4 days')::date THEN
   RAISE EXCEPTION 'Este mês fica disponível para acerto no dia 5 do mês seguinte.';
  END IF;
  IF (row_data.report->>'net_cents')::bigint<0 THEN RAISE EXCEPTION 'Há um mês com saldo negativo. Confira os ajustes antes de acertar.'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM public.tom_financial_closings c CROSS JOIN LATERAL jsonb_array_elements(c.report->'lines') l
 WHERE c.status='draft' AND c.month IN (SELECT (value->>'month')::date FROM jsonb_array_elements(p_items))
 GROUP BY l->>'payment_id' HAVING count(*)>1) THEN RAISE EXCEPTION 'Há ajustes repetidos entre os meses. Atualize e confira antes de acertar.'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_items) ORDER BY value->>'month' LOOP
  SELECT * INTO row_data FROM public.tom_financial_closings WHERE month=(item->>'month')::date;
  IF row_data.status='paid' THEN CONTINUE; END IF;
  FOR line IN SELECT value FROM jsonb_array_elements(row_data.report->'lines') LOOP
   INSERT INTO public.tom_recognized_payments(payment_id,month,net_cents,refund_cents,tax_cents,allocation)
   VALUES(line->>'payment_id',line->>'original_month',(line->>'net_cents')::bigint,(line->>'refund_cents')::bigint,(line->>'tax_cents')::bigint,line->'allocation')
   ON CONFLICT(payment_id) DO UPDATE SET net_cents=excluded.net_cents,refund_cents=excluded.refund_cents,tax_cents=excluded.tax_cents,allocation=excluded.allocation;
  END LOOP;
  UPDATE public.tom_financial_closings SET status='paid',paid_at=now(),paid_by=auth.uid() WHERE month=row_data.month;
  changed:=true;
 END LOOP;
 IF changed THEN UPDATE public.tom_closing_state SET revision=revision+1 WHERE id=true; END IF;
 RETURN QUERY SELECT * FROM public.tom_financial_closings WHERE month IN (SELECT (value->>'month')::date FROM jsonb_array_elements(p_items)) ORDER BY month;
END;$$;
REVOKE ALL ON FUNCTION public.settle_tom_closing_months(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.settle_tom_closing_months(jsonb) TO authenticated;
