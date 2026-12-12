-- Rollout remains off until the tables and all handlers have been installed.
CREATE TABLE public.cart_settings(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),enabled boolean NOT NULL DEFAULT false);
INSERT INTO public.cart_settings VALUES(true,false);
ALTER TABLE public.cart_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cart_settings FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.cart_settings TO service_role;

-- A purchase is a gateway charge; cart items are immutable reporting lines.
CREATE TABLE public.cart_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id),
 request_id uuid NOT NULL, quote_id text NOT NULL, items jsonb NOT NULL,
 total_cents bigint NOT NULL CHECK(total_cents>0 AND total_cents<=10000000),
 refund_cents bigint NOT NULL DEFAULT 0 CHECK(refund_cents>=0),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved')),
 preference_status text NOT NULL DEFAULT 'new' CHECK(preference_status IN('new','creating','ready')),
 preference_url text, payment_id text UNIQUE, created_at timestamptz NOT NULL DEFAULT now(),
 approved_at timestamptz, expires_at timestamptz NOT NULL DEFAULT now()+interval '30 minutes',
 UNIQUE(user_id,request_id)
);
CREATE TABLE public.cart_order_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.cart_orders(id),
 product_type text NOT NULL CHECK(product_type IN('course','ebook','combo','package')),
 product_id uuid NOT NULL, product_name text NOT NULL, amount_cents bigint NOT NULL CHECK(amount_cents>0),
 UNIQUE(order_id,product_type,product_id)
);
ALTER TABLE public.cart_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY cart_owner_read ON public.cart_orders FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY cart_item_owner_read ON public.cart_order_items FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.id=order_id AND o.user_id=auth.uid()));
REVOKE ALL ON public.cart_orders,public.cart_order_items FROM anon,authenticated;
GRANT SELECT ON public.cart_orders,public.cart_order_items TO authenticated;
GRANT ALL ON public.cart_orders,public.cart_order_items TO service_role;

CREATE FUNCTION public.create_cart_order(_user_id uuid,_request_id uuid,_quote_id text,_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE oid uuid; line jsonb; total bigint;
BEGIN
 IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'Invalid cart'; END IF;
 SELECT sum((x->>'amount_cents')::bigint) INTO total FROM jsonb_array_elements(_items)x;
 INSERT INTO cart_orders(user_id,request_id,quote_id,items,total_cents) VALUES(_user_id,_request_id,_quote_id,_items,total)
 ON CONFLICT(user_id,request_id) DO NOTHING RETURNING id INTO oid;
 IF oid IS NULL THEN
  SELECT id INTO oid FROM cart_orders WHERE user_id=_user_id AND request_id=_request_id AND quote_id=_quote_id AND items=_items;
  IF oid IS NULL THEN RAISE EXCEPTION 'Cart request already used'; END IF;
  RETURN oid;
 END IF;
 FOR line IN SELECT * FROM jsonb_array_elements(_items) LOOP
  INSERT INTO cart_order_items(order_id,product_type,product_id,product_name,amount_cents)
  VALUES(oid,line->>'type',(line->>'id')::uuid,line->>'name',(line->>'amount_cents')::bigint);
 END LOOP;
 RETURN oid;
END $$;
REVOKE ALL ON FUNCTION public.create_cart_order(uuid,uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_cart_order(uuid,uuid,text,jsonb) TO service_role;

CREATE FUNCTION public.fulfill_cart_order(_order_id uuid,_payment_id text,_total_cents bigint,_paid_at timestamptz)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o cart_orders; l cart_order_items; tab text; fk text;
BEGIN
 SELECT * INTO STRICT o FROM cart_orders WHERE id=_order_id FOR UPDATE;
 IF o.total_cents<>_total_cents OR _payment_id!~'^[0-9]+$' THEN RAISE EXCEPTION 'Invalid cart payment'; END IF;
 IF o.payment_id IS NOT NULL AND o.payment_id<>_payment_id THEN RAISE EXCEPTION 'Cart already paid with another payment'; END IF;
 IF o.status='approved' THEN RETURN; END IF;
 FOR l IN SELECT * FROM cart_order_items WHERE order_id=o.id ORDER BY product_type,product_id LOOP
  IF l.product_type='combo' THEN
   PERFORM public.grant_combo_access(o.user_id,l.product_id,_payment_id,l.amount_cents/100.0,'BRL','mercadopago');
  ELSE
   tab:=CASE l.product_type WHEN 'course' THEN 'user_courses' WHEN 'ebook' THEN 'user_ebooks' WHEN 'package' THEN 'user_packages' END;
   fk:=CASE l.product_type WHEN 'course' THEN 'course_id' WHEN 'ebook' THEN 'ebook_id' WHEN 'package' THEN 'package_id' END;
   EXECUTE format('INSERT INTO public.%I(user_id,%I,source,mercadopago_payment_id,amount,currency,purchased_at,expires_at) VALUES($1,$2,''mercadopago'',$3,$4,''BRL'',$5,CASE WHEN $6=''ebook'' OR EXISTS(SELECT 1 FROM public.user_lifetime_access WHERE user_id=$1) THEN NULL ELSE now()+interval ''1 year'' END) ON CONFLICT(user_id,%I) DO UPDATE SET source=EXCLUDED.source,mercadopago_payment_id=EXCLUDED.mercadopago_payment_id,amount=EXCLUDED.amount,currency=EXCLUDED.currency,purchased_at=EXCLUDED.purchased_at,expires_at=CASE WHEN %I.expires_at IS NULL OR EXCLUDED.expires_at IS NULL THEN NULL ELSE greatest(%I.expires_at,EXCLUDED.expires_at) END,refunded_at=NULL,refund_amount=NULL,refund_id=NULL',tab,fk,fk,tab,tab)
   USING o.user_id,l.product_id,_payment_id,l.amount_cents/100.0,_paid_at,l.product_type;
  END IF;
  IF l.product_type='course' THEN
   INSERT INTO user_packages(user_id,package_id,purchased_at,expires_at,source)
   SELECT o.user_id,cp.package_id,_paid_at,CASE WHEN EXISTS(SELECT 1 FROM user_lifetime_access WHERE user_id=o.user_id) THEN NULL ELSE now()+interval '1 year' END,'mercadopago'
   FROM course_packages cp WHERE cp.course_id=l.product_id
   ON CONFLICT(user_id,package_id) DO UPDATE SET expires_at=CASE WHEN user_packages.expires_at IS NULL OR EXCLUDED.expires_at IS NULL THEN NULL ELSE greatest(user_packages.expires_at,EXCLUDED.expires_at) END;
  ELSIF l.product_type='combo' THEN
   INSERT INTO user_ebooks(user_id,ebook_id,purchased_at,expires_at,source)
   SELECT o.user_id,ce.ebook_id,_paid_at,NULL,'mercadopago' FROM combo_ebooks ce WHERE ce.combo_id=l.product_id
   ON CONFLICT(user_id,ebook_id) DO UPDATE SET expires_at=NULL,refunded_at=NULL,refund_amount=NULL,refund_id=NULL;
  END IF;
 END LOOP;
 INSERT INTO purchases(user_id,product_type,product_name,gateway,amount_paid,currency,status,transaction_id,metadata)
 VALUES(o.user_id,'cart',(SELECT string_agg(product_name,' + ' ORDER BY product_name) FROM cart_order_items WHERE order_id=o.id),'mercado_pago',o.total_cents/100.0,'BRL','approved',_payment_id,jsonb_build_object('app','drinkeros','cart_order_id',o.id))
 ON CONFLICT(gateway,transaction_id) DO NOTHING;
 UPDATE cart_orders SET status='approved',payment_id=_payment_id,approved_at=_paid_at WHERE id=o.id;
END $$;
REVOKE ALL ON FUNCTION public.fulfill_cart_order(uuid,text,bigint,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_cart_order(uuid,text,bigint,timestamptz) TO service_role;

-- An earlier approval webhook can be delayed. Refund events still record the
-- financial ledger, without granting content that now needs manual review.
CREATE FUNCTION public.record_cart_refund(_order_id uuid,_payment_id text,_refund_cents bigint,_paid_at timestamptz)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o cart_orders;
BEGIN
 SELECT * INTO STRICT o FROM cart_orders WHERE id=_order_id FOR UPDATE;
 IF _refund_cents<=0 OR _refund_cents>o.total_cents OR _payment_id!~'^[0-9]+$' THEN RAISE EXCEPTION 'Invalid cart refund'; END IF;
 IF o.payment_id IS NOT NULL AND o.payment_id<>_payment_id THEN RAISE EXCEPTION 'Cart payment mismatch'; END IF;
 INSERT INTO purchases(user_id,product_type,product_name,gateway,amount_paid,currency,status,transaction_id,metadata)
 VALUES(o.user_id,'cart',(SELECT string_agg(product_name,' + ' ORDER BY product_name) FROM cart_order_items WHERE order_id=o.id),'mercado_pago',o.total_cents/100.0,'BRL',CASE WHEN _refund_cents=o.total_cents THEN 'refunded' ELSE 'approved' END,_payment_id,jsonb_build_object('app','drinkeros','cart_order_id',o.id))
 ON CONFLICT(gateway,transaction_id) DO UPDATE SET status=EXCLUDED.status;
 UPDATE cart_orders SET status='approved',payment_id=_payment_id,approved_at=coalesce(approved_at,_paid_at),refund_cents=_refund_cents WHERE id=o.id;
END $$;
REVOKE ALL ON FUNCTION public.record_cart_refund(uuid,text,bigint,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_cart_refund(uuid,text,bigint,timestamptz) TO service_role;

-- Keep each cart item visible, excluding propagated access rows and the charge header.
CREATE OR REPLACE FUNCTION public.admin_orders(p_search text DEFAULT NULL::text, p_source text DEFAULT NULL::text, p_product_type text DEFAULT NULL::text, p_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 100, p_offset integer DEFAULT 0)
 RETURNS TABLE(id text, user_id uuid, buyer_name text, buyer_email text, buyer_phone text, product_type text, product_id uuid, product_name text, amount numeric, currency text, source text, payment_method text, purchased_at timestamp with time zone, external_ref text, refunded_at timestamp with time zone, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_term text; v_is_admin boolean; v_is_partner boolean;
BEGIN
  v_is_admin := public.is_admin(auth.uid());
  v_is_partner := public.is_partner(auth.uid());

  IF NOT (v_is_admin OR v_is_partner) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  v_term := nullif(trim(coalesce(p_search, '')), '');

  RETURN QUERY
  WITH vip_ranked AS (
    SELECT
      vp.*,
      row_number() OVER (
        PARTITION BY COALESCE(
          vp.stripe_invoice_id,
          vp.stripe_payment_intent_id,
          vp.metadata->>'purchase_transaction_id', vp.metadata->>'mercadopago_payment_id',
          vp.metadata->>'session_id',
          vp.id::text
        )
        ORDER BY COALESCE(vp.paid_at, vp.created_at) ASC, vp.created_at ASC
      ) AS payment_rank
    FROM public.vip_payments vp
    WHERE vp.status IN ('paid','refunded')
      AND NOT (
        vp.stripe_subscription_id IS NOT NULL
        AND vp.stripe_invoice_id IS NULL
        AND vp.metadata ? 'session_id'
        AND EXISTS (
          SELECT 1 FROM public.vip_payments invoice_row
          WHERE invoice_row.status IN ('paid','refunded')
            AND invoice_row.stripe_invoice_id IS NOT NULL
            AND invoice_row.stripe_subscription_id = vp.stripe_subscription_id
            AND abs(extract(epoch FROM (COALESCE(invoice_row.paid_at, invoice_row.created_at) - COALESCE(vp.paid_at, vp.created_at)))) <= 86400
        )
      )
  ),
  legacy_raw AS (
    SELECT
      'vip:' || vp.id::text AS id,
      vp.user_id,
      'clube'::text AS product_type,
      NULL::uuid AS product_id,
      'Clube dos Drinkeros'::text AS product_name,
      CASE WHEN vp.refunded_at IS NOT NULL THEN 0::numeric ELSE vp.amount END AS amount,
      vp.currency,
      CASE
        WHEN vp.metadata->>'source' = 'mercadopago' THEN 'mercadopago'
        WHEN vp.metadata ? 'mercadopago_payment_id' THEN 'mercadopago'
        WHEN vp.stripe_invoice_id IS NOT NULL OR vp.stripe_payment_intent_id IS NOT NULL OR vp.stripe_subscription_id IS NOT NULL THEN 'stripe'
        ELSE 'stripe'
      END AS source,
      vp.payment_method AS payment_method,
      COALESCE(vp.paid_at, vp.created_at) AS purchased_at,
      COALESCE(vp.stripe_invoice_id, vp.stripe_payment_intent_id, vp.metadata->>'purchase_transaction_id', vp.metadata->>'mercadopago_payment_id', vp.metadata->>'session_id', vp.stripe_subscription_id) AS external_ref,
      vp.refunded_at
    FROM vip_ranked vp
    WHERE vp.payment_rank = 1

    UNION ALL
    SELECT 'course:' || uc.id::text, uc.user_id, 'curso', uc.course_id,
           c.name,
           CASE WHEN uc.refunded_at IS NOT NULL THEN 0::numeric ELSE COALESCE(uc.amount, c.price) END,
           COALESCE(uc.currency, 'BRL'), uc.source,
           (SELECT pu.metadata->>'payment_method' FROM public.purchases pu
              WHERE pu.gateway = 'mercado_pago' AND pu.transaction_id = uc.mercadopago_payment_id LIMIT 1) AS payment_method,
           uc.purchased_at,
           COALESCE(uc.mercadopago_payment_id, uc.stripe_payment_intent_id, uc.stripe_session_id),
           uc.refunded_at
    FROM public.user_courses uc
    JOIN public.courses c ON c.id = uc.course_id
    WHERE uc.source IN ('stripe','mercadopago')
      AND COALESCE(uc.mercadopago_payment_id, uc.stripe_payment_intent_id, uc.stripe_session_id) IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.user_combos combo_access
        JOIN public.combo_courses cc ON cc.combo_id = combo_access.combo_id
        WHERE combo_access.user_id = uc.user_id
          AND cc.course_id = uc.course_id
          AND combo_access.source IN ('stripe','mercadopago')
          AND abs(extract(epoch FROM (combo_access.purchased_at - uc.purchased_at))) <= 300
      )

    UNION ALL
    SELECT 'ebook:' || ue.id::text, ue.user_id, 'ebook', ue.ebook_id,
           e.name,
           CASE WHEN ue.refunded_at IS NOT NULL THEN 0::numeric ELSE COALESCE(ue.amount, e.price) END,
           COALESCE(ue.currency, 'BRL'), ue.source,
           (SELECT pu.metadata->>'payment_method' FROM public.purchases pu
              WHERE pu.gateway = 'mercado_pago' AND pu.transaction_id = ue.mercadopago_payment_id LIMIT 1) AS payment_method,
           ue.purchased_at,
           COALESCE(ue.mercadopago_payment_id, ue.stripe_payment_intent_id, ue.stripe_session_id),
           ue.refunded_at
    FROM public.user_ebooks ue
    JOIN public.ebooks e ON e.id = ue.ebook_id
    WHERE ue.source IN ('stripe','mercadopago')
      AND COALESCE(ue.mercadopago_payment_id, ue.stripe_payment_intent_id, ue.stripe_session_id) IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.user_combos combo_access
        JOIN public.combo_ebooks ce ON ce.combo_id = combo_access.combo_id
        WHERE combo_access.user_id = ue.user_id
          AND ce.ebook_id = ue.ebook_id
          AND combo_access.source IN ('stripe','mercadopago')
          AND abs(extract(epoch FROM (combo_access.purchased_at - ue.purchased_at))) <= 300
      )

    UNION ALL
    SELECT 'combo:' || ucb.id::text, ucb.user_id, 'combo', ucb.combo_id,
           cb.name,
           CASE WHEN ucb.refunded_at IS NOT NULL THEN 0::numeric ELSE COALESCE(ucb.amount, cb.price) END,
           COALESCE(ucb.currency, 'BRL'), ucb.source,
           (SELECT pu.metadata->>'payment_method' FROM public.purchases pu
              WHERE pu.gateway = 'mercado_pago' AND pu.transaction_id = ucb.mercadopago_payment_id LIMIT 1) AS payment_method,
           ucb.purchased_at,
           COALESCE(ucb.mercadopago_payment_id, ucb.stripe_payment_intent_id, ucb.stripe_session_id),
           ucb.refunded_at
    FROM public.user_combos ucb
    JOIN public.combos cb ON cb.id = ucb.combo_id
    WHERE ucb.source IN ('stripe','mercadopago')

    UNION ALL
    SELECT 'package:' || up.id::text, up.user_id, 'pacote', up.package_id,
           pk.name,
           CASE WHEN up.refunded_at IS NOT NULL THEN 0::numeric ELSE COALESCE(up.amount, pk.price) END,
           COALESCE(up.currency, 'BRL'), up.source,
           (SELECT pu.metadata->>'payment_method' FROM public.purchases pu
              WHERE pu.gateway = 'mercado_pago' AND pu.transaction_id = up.mercadopago_payment_id LIMIT 1) AS payment_method,
           up.purchased_at,
           COALESCE(up.mercadopago_payment_id, up.stripe_payment_intent_id, up.stripe_session_id),
           up.refunded_at
    FROM public.user_packages up
    JOIN public.packages pk ON pk.id = up.package_id
    WHERE up.source IN ('stripe','mercadopago')
      AND NOT EXISTS (
        SELECT 1 FROM public.user_courses uc2
        JOIN public.course_packages cp ON cp.course_id = uc2.course_id
        WHERE uc2.user_id = up.user_id
          AND cp.package_id = up.package_id
          AND uc2.source IN ('stripe','mercadopago')
          AND abs(extract(epoch FROM (uc2.purchased_at - up.purchased_at))) <= 300
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.user_combos ucb2
        JOIN public.combo_courses cc ON cc.combo_id = ucb2.combo_id
        JOIN public.course_packages cp2 ON cp2.course_id = cc.course_id
        WHERE ucb2.user_id = up.user_id
          AND cp2.package_id = up.package_id
          AND ucb2.source IN ('stripe','mercadopago')
          AND abs(extract(epoch FROM (ucb2.purchased_at - up.purchased_at))) <= 300
      )
  ),
  cart_refund_lines AS (
    SELECT i.*,floor(i.amount_cents*o.refund_cents::numeric/o.total_cents)::bigint allocated_refund,
      row_number() OVER(PARTITION BY i.order_id ORDER BY (i.amount_cents*o.refund_cents::numeric/o.total_cents-floor(i.amount_cents*o.refund_cents::numeric/o.total_cents)) DESC,i.id) rounding_rank,
      sum(floor(i.amount_cents*o.refund_cents::numeric/o.total_cents)) OVER(PARTITION BY i.order_id) allocated_total
    FROM public.cart_order_items i JOIN public.cart_orders o ON o.id=i.order_id WHERE o.status='approved'
  ),
  legacy_base AS (
    SELECT r.* FROM legacy_raw r
    WHERE NOT EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.payment_id=r.external_ref AND r.source='mercadopago')
    UNION ALL
    SELECT 'cartline:'||i.id::text,o.user_id,
      CASE i.product_type WHEN 'course' THEN 'curso' WHEN 'package' THEN 'pacote' ELSE i.product_type END,
      i.product_id,i.product_name,(i.amount_cents-i.allocated_refund-CASE WHEN i.rounding_rank<=o.refund_cents-i.allocated_total THEN 1 ELSE 0 END)/100.0,'BRL'::text,'mercadopago'::text,
      p.metadata->>'payment_method',o.approved_at,o.payment_id,CASE WHEN o.refund_cents=o.total_cents THEN p.updated_at ELSE NULL::timestamptz END
    FROM public.cart_orders o JOIN cart_refund_lines i ON i.order_id=o.id
    JOIN public.purchases p ON p.gateway='mercado_pago' AND p.transaction_id=o.payment_id
    WHERE o.status='approved'
  ),
  confirmed_purchases AS (
    SELECT
      'purchase:' || p.id::text AS id,
      p.user_id,
      CASE p.product_type
        WHEN 'club' THEN 'clube'
        WHEN 'course' THEN 'curso'
        WHEN 'package' THEN 'pacote'
        ELSE p.product_type
      END::text AS product_type,
      CASE
        WHEN p.product_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        THEN p.product_id::uuid
        ELSE NULL::uuid
      END AS product_id,
      p.product_name,
      CASE WHEN p.status = 'refunded' THEN 0::numeric ELSE p.amount_paid END AS amount,
      p.currency,
      CASE WHEN p.gateway = 'mercado_pago' THEN 'mercadopago' ELSE p.gateway END AS source,
      p.metadata->>'payment_method' AS payment_method,
      p.created_at AS purchased_at,
      p.transaction_id AS external_ref,
      CASE WHEN p.status = 'refunded' THEN p.updated_at ELSE NULL::timestamptz END AS refunded_at
    FROM public.purchases p
    WHERE p.status IN ('paid','active','approved','refunded')
      AND p.gateway IN ('mercado_pago')
      AND NOT EXISTS (
        SELECT 1 FROM legacy_base lb
        WHERE lb.external_ref IS NOT NULL
          AND (
            lb.external_ref = p.transaction_id
            OR lb.external_ref = p.metadata->>'session_id'
          )
      )
  ),
  base AS (
    SELECT * FROM legacy_base
    UNION ALL
    SELECT * FROM confirmed_purchases
  ),
  enriched AS (
    SELECT b.*, pr.full_name AS buyer_name, pr.email AS buyer_email, pr.phone AS buyer_phone
    FROM base b
    LEFT JOIN public.profiles pr ON pr.user_id = b.user_id
  ),
  filtered AS (
    SELECT * FROM enriched e
    WHERE e.source <> 'stripe'
      AND (p_source IS NULL OR e.source = p_source)
      AND (p_product_type IS NULL OR e.product_type = p_product_type)
      AND (p_from IS NULL OR e.purchased_at >= p_from)
      AND (p_to IS NULL OR e.purchased_at <= p_to)
      AND (
        v_is_admin OR EXISTS (
          SELECT 1 FROM public.partner_products pp
          WHERE pp.user_id = auth.uid()
            AND pp.product_type = e.product_type
            AND (pp.product_id IS NOT DISTINCT FROM e.product_id)
        )
      )
      AND (
        v_term IS NULL OR
        e.buyer_email ILIKE '%' || v_term || '%' OR
        e.buyer_name ILIKE '%' || v_term || '%' OR
        e.buyer_phone ILIKE '%' || v_term || '%' OR
        e.product_name ILIKE '%' || v_term || '%' OR
        e.external_ref ILIKE '%' || v_term || '%'
      )
  ),
  cnt AS (SELECT count(*) AS total FROM filtered)
  SELECT f.id, f.user_id, f.buyer_name, f.buyer_email, f.buyer_phone,
    f.product_type, f.product_id, f.product_name, f.amount, f.currency,
    f.source, f.payment_method, f.purchased_at, f.external_ref, f.refunded_at, cnt.total
  FROM filtered f, cnt
  ORDER BY f.purchased_at DESC NULLS LAST
  LIMIT p_limit OFFSET p_offset;
END;
$function$;


-- Invoice immutable cart lines, never mutable entitlement amounts.
CREATE OR REPLACE FUNCTION public.nibo_get_order(p_order_id text)
RETURNS TABLE(
  id text, user_id uuid, buyer_name text, buyer_email text, buyer_phone text,
  product_type text, product_id uuid, product_name text, amount numeric, currency text,
  source text, purchased_at timestamp with time zone, external_ref text
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_prefix text := split_part(p_order_id, ':', 1);
  v_uuid uuid := nullif(split_part(p_order_id, ':', 2), '')::uuid;
BEGIN
  IF v_uuid IS NULL THEN RETURN; END IF;

  IF v_prefix = 'cartline' THEN
    RETURN QUERY SELECT 'cartline:'||i.id::text,o.user_id,pr.full_name,pr.email,pr.phone,
      CASE i.product_type WHEN 'course' THEN 'curso' WHEN 'package' THEN 'pacote' ELSE i.product_type END,
      i.product_id,i.product_name,i.amount_cents/100.0,'BRL'::text,'mercadopago'::text,o.approved_at,o.payment_id
    FROM public.cart_order_items i JOIN public.cart_orders o ON o.id=i.order_id LEFT JOIN public.profiles pr ON pr.user_id=o.user_id
    WHERE i.id=v_uuid AND o.status='approved' AND o.refund_cents=0;
  ELSIF v_prefix = 'vip' THEN
    RETURN QUERY
    SELECT 'vip:'||vp.id::text, vp.user_id, pr.full_name, pr.email, pr.phone,
           'clube'::text, NULL::uuid, 'Clube dos Drinkeros'::text,
           vp.amount, vp.currency,
           CASE WHEN vp.metadata->>'source' = 'mercadopago' OR vp.metadata ? 'mercadopago_payment_id' THEN 'mercadopago' ELSE 'stripe' END,
           COALESCE(vp.paid_at, vp.created_at),
           COALESCE(vp.stripe_invoice_id, vp.stripe_payment_intent_id, vp.metadata->>'mercadopago_payment_id', vp.metadata->>'session_id', vp.stripe_subscription_id)
    FROM vip_payments vp LEFT JOIN profiles pr ON pr.user_id = vp.user_id
    WHERE vp.id = v_uuid;
  ELSIF v_prefix = 'course' THEN
    RETURN QUERY
    SELECT 'course:'||uc.id::text, uc.user_id, pr.full_name, pr.email, pr.phone,
           'curso'::text, uc.course_id, c.name, uc.amount, COALESCE(uc.currency,'BRL'),
           uc.source, uc.purchased_at,
           COALESCE(uc.mercadopago_payment_id, uc.stripe_payment_intent_id, uc.stripe_session_id)
    FROM user_courses uc JOIN courses c ON c.id=uc.course_id LEFT JOIN profiles pr ON pr.user_id=uc.user_id
    WHERE uc.id = v_uuid AND NOT EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.payment_id=uc.mercadopago_payment_id);
  ELSIF v_prefix = 'ebook' THEN
    RETURN QUERY
    SELECT 'ebook:'||ue.id::text, ue.user_id, pr.full_name, pr.email, pr.phone,
           'ebook'::text, ue.ebook_id, e.name, ue.amount, COALESCE(ue.currency,'BRL'),
           ue.source, ue.purchased_at,
           COALESCE(ue.mercadopago_payment_id, ue.stripe_payment_intent_id, ue.stripe_session_id)
    FROM user_ebooks ue JOIN ebooks e ON e.id=ue.ebook_id LEFT JOIN profiles pr ON pr.user_id=ue.user_id
    WHERE ue.id = v_uuid AND NOT EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.payment_id=ue.mercadopago_payment_id);
  ELSIF v_prefix = 'combo' THEN
    RETURN QUERY
    SELECT 'combo:'||ucb.id::text, ucb.user_id, pr.full_name, pr.email, pr.phone,
           'combo'::text, ucb.combo_id, cb.name, ucb.amount, COALESCE(ucb.currency,'BRL'),
           ucb.source, ucb.purchased_at,
           COALESCE(ucb.mercadopago_payment_id, ucb.stripe_payment_intent_id, ucb.stripe_session_id)
    FROM user_combos ucb JOIN combos cb ON cb.id=ucb.combo_id LEFT JOIN profiles pr ON pr.user_id=ucb.user_id
    WHERE ucb.id = v_uuid AND NOT EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.payment_id=ucb.mercadopago_payment_id);
  ELSIF v_prefix = 'package' THEN
    RETURN QUERY
    SELECT 'package:'||up.id::text, up.user_id, pr.full_name, pr.email, pr.phone,
           'pacote'::text, up.package_id, pk.name, up.amount, COALESCE(up.currency,'BRL'),
           up.source, up.purchased_at,
           COALESCE(up.mercadopago_payment_id, up.stripe_payment_intent_id, up.stripe_session_id)
    FROM user_packages up JOIN packages pk ON pk.id=up.package_id LEFT JOIN profiles pr ON pr.user_id=up.user_id
    WHERE up.id = v_uuid AND NOT EXISTS(SELECT 1 FROM public.cart_orders o WHERE o.payment_id=up.mercadopago_payment_id);
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.nibo_get_order(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nibo_get_order(text) TO service_role;