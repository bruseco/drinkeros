-- Install via the project's migration runner, then enable after handler checks.
ALTER TABLE public.cart_settings ADD COLUMN IF NOT EXISTS catalog20_enabled boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.admin_catalog20_settings(p_enabled boolean DEFAULT NULL)
RETURNS TABLE(enabled boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'super_admin') THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF p_enabled IS NOT NULL THEN
  UPDATE public.cart_settings SET catalog20_enabled=p_enabled WHERE singleton;
 END IF;
 RETURN QUERY SELECT c.catalog20_enabled FROM public.cart_settings c WHERE c.singleton;
END $$;
REVOKE ALL ON FUNCTION public.admin_catalog20_settings(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_catalog20_settings(boolean) TO authenticated;

-- Annual catalog promotion follows the existing annual checkout contract;
-- monthly card subscriptions keep their fixed R$7 amount.
ALTER TABLE public.club_guest_checkouts DROP CONSTRAINT club_guest_checkouts_amount_check;
ALTER TABLE public.club_guest_checkouts ADD CONSTRAINT club_guest_checkouts_amount_check CHECK(
 (billing_months=12 AND amount IN(47,87,97,157.60,197)) OR
 (billing_months=1 AND amount=7 AND method='card')
);
