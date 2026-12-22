CREATE TABLE public.rand_timed_offers (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid NOT NULL UNIQUE,
  started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  expires_at timestamptz NOT NULL DEFAULT clock_timestamp() + interval '20 minutes',
  offer_price numeric(10,2) NOT NULL DEFAULT 197 CHECK (offer_price=197),
  full_price numeric(10,2) NOT NULL DEFAULT 497 CHECK (full_price=497),
  CHECK (expires_at > started_at)
);
ALTER TABLE public.rand_timed_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rand_timed_offers FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.rand_timed_offers TO service_role;
CREATE OR REPLACE FUNCTION public.rand_timed_offer_quote(_visitor uuid DEFAULT NULL, _token uuid DEFAULT NULL, _activate boolean DEFAULT false)
RETURNS TABLE (token uuid, visitor_id uuid, started_at timestamptz, expires_at timestamptz, price numeric, full_price numeric, expired boolean, server_now timestamptz)
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE n timestamptz := clock_timestamp();
BEGIN
  IF _activate AND _token IS NULL AND _visitor IS NOT NULL THEN
    INSERT INTO rand_timed_offers(visitor_id,started_at,expires_at) VALUES(_visitor,n,n+interval '20 minutes')
    ON CONFLICT ON CONSTRAINT rand_timed_offers_visitor_id_key DO NOTHING;
  END IF;
  RETURN QUERY SELECT r.token,r.visitor_id,r.started_at,r.expires_at,
    CASE WHEN n < r.expires_at THEN r.offer_price ELSE r.full_price END,
    r.full_price,n >= r.expires_at,n
  FROM rand_timed_offers r WHERE (_token IS NOT NULL AND r.token=_token) OR (_token IS NULL AND r.visitor_id=_visitor);
END;
$$;
REVOKE ALL ON FUNCTION public.rand_timed_offer_quote(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.rand_timed_offer_quote(uuid,uuid,boolean) TO service_role;

-- Report the current phase; prior v1 events and purchases remain unchanged.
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
      AND e.metadata->>'rand_experiment' = 'rand-offer-v2'
      AND e.metadata->>'rand_variant' IN ('a', 'b')
      AND e.metadata->>'rand_visitor' IS NOT NULL
    ORDER BY e.metadata->>'rand_visitor', e.created_at, e.id
  )
  SELECT c.assignment, count(*),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.page_funnel_events e
      WHERE e.page_key = 'rand' AND e.event = 'offer_1_revealed'
        AND e.metadata->>'rand_experiment' = 'rand-offer-v2'
        AND e.metadata->>'rand_variant' = c.assignment
        AND e.metadata->>'rand_visitor' = c.visitor AND e.created_at >= c.exposed_at
        AND (_until IS NULL OR e.created_at < _until)
    )),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.page_funnel_events e
      WHERE e.page_key = 'rand' AND e.event IN ('checkout_1_started', 'checkout_2_started')
        AND e.metadata->>'rand_experiment' = 'rand-offer-v2'
        AND e.metadata->>'rand_variant' = c.assignment
        AND e.metadata->>'rand_visitor' = c.visitor AND e.created_at >= c.exposed_at
        AND (_until IS NULL OR e.created_at < _until)
    )),
    count(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.purchases p
      WHERE p.gateway = 'mercado_pago' AND p.product_type = 'combo'
        AND p.status IN ('approved', 'paid') AND p.amount_paid > 0
        AND p.metadata->>'rand_experiment' = 'rand-offer-v2'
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
