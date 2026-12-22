CREATE OR REPLACE FUNCTION public.get_rand_offer_experiment(_since timestamptz DEFAULT NULL, _until timestamptz DEFAULT NULL)
RETURNS TABLE (variant text, visitors bigint, opened_offer bigint, clicked_checkout bigint, buyers bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT coalesce(public.is_admin(auth.uid()) OR public.is_partner(auth.uid()), false) THEN
    RAISE EXCEPTION 'Acesso restrito' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH cohort AS (
    SELECT DISTINCT ON (e.metadata->>'rand_visitor')
      e.metadata->>'rand_visitor' AS visitor,
      e.metadata->>'rand_variant' AS assignment,
      e.created_at AS exposed_at
    FROM public.page_funnel_events e
    WHERE e.page_key = 'rand' AND e.event = 'pageview'
      AND e.metadata->>'rand_experiment' = 'rand-offer-v1'
      AND e.metadata->>'rand_variant' IN ('a', 'b')
      AND e.metadata->>'rand_visitor' IS NOT NULL
    ORDER BY e.metadata->>'rand_visitor', e.created_at, e.id
  )
  SELECT c.assignment, count(*),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.page_funnel_events e
      WHERE e.page_key = 'rand' AND e.event = 'offer_1_revealed'
        AND e.metadata->>'rand_experiment' = 'rand-offer-v1'
        AND e.metadata->>'rand_variant' = c.assignment
        AND e.metadata->>'rand_visitor' = c.visitor AND e.created_at >= c.exposed_at
        AND (_until IS NULL OR e.created_at < _until)
    )),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.page_funnel_events e
      WHERE e.page_key = 'rand' AND e.event IN ('checkout_1_started', 'checkout_2_started')
        AND e.metadata->>'rand_experiment' = 'rand-offer-v1'
        AND e.metadata->>'rand_variant' = c.assignment
        AND e.metadata->>'rand_visitor' = c.visitor AND e.created_at >= c.exposed_at
        AND (_until IS NULL OR e.created_at < _until)
    )),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.purchases p
      WHERE p.gateway = 'mercado_pago' AND p.product_type = 'combo'
        AND p.status IN ('approved', 'paid') AND p.amount_paid > 0
        AND p.metadata->>'rand_experiment' = 'rand-offer-v1'
        AND p.metadata->>'rand_variant' = c.assignment
        AND p.metadata->>'rand_visitor' = c.visitor AND p.created_at >= c.exposed_at
        AND (_until IS NULL OR p.created_at < _until)
    ))
  FROM cohort c
  WHERE (_since IS NULL OR c.exposed_at >= _since)
    AND (_until IS NULL OR c.exposed_at < _until)
  GROUP BY c.assignment
  ORDER BY c.assignment;
END;
$$;
REVOKE ALL ON FUNCTION public.get_rand_offer_experiment(timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_rand_offer_experiment(timestamptz, timestamptz) TO authenticated;
