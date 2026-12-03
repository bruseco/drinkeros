-- Dedicated Tom read access; no admin or generic partner role.
CREATE TABLE public.tom_closing_viewers (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.tom_closing_viewers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tom_closing_viewers FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.tom_closing_viewers TO service_role;
CREATE FUNCTION public.can_view_tom_closing()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM public.tom_closing_viewers WHERE user_id=auth.uid())
$$;
REVOKE ALL ON FUNCTION public.can_view_tom_closing() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_view_tom_closing() TO authenticated;
CREATE FUNCTION public.view_tom_closings()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.can_view_tom_closing() THEN RAISE EXCEPTION 'Acesso negado.'; END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
 'month',c.month,'status',c.status,'draft_id',c.draft_id,'synced_at',c.synced_at,
 'paid_at',c.paid_at,'carried_to',c.carried_to,'report',c.report) ORDER BY c.month DESC)
 FROM public.tom_financial_closings c),'[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.view_tom_closings() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.view_tom_closings() TO authenticated;
CREATE POLICY tom_wp_sales_viewer_read ON public.tom_wordpress_sales FOR SELECT TO authenticated
 USING(public.can_view_tom_closing() AND product_id<>'87452');
CREATE POLICY tom_wp_allocations_viewer_read ON public.tom_wordpress_allocations FOR SELECT TO authenticated
 USING(public.can_view_tom_closing() AND product_id<>'87452');
-- Confirmed original offer composition and full prices, not current LearnDash links.
UPDATE public.tom_wordpress_allocations SET numerator=1194,denominator=2588,
 basis='Confirmado pelo proprietário em 03/12/2026: Mixologia 797 + DrinkDelivery 397 (Tom); Bar para Eventos 997 + Bartender a Bordo 397; total 2588. Desconto proporcional.',needs_review=false
 WHERE product_id IN ('78077','83849');
UPDATE public.tom_wordpress_allocations SET numerator=1194,denominator=3679,
 basis='Confirmado pelo proprietário em 03/12/2026: Mixologia 797 + DrinkDelivery 397 (Tom); Bar para Eventos 997; Bartender a Bordo 397; Xperience 497; Ingredientes Artesanais 397; Clube anual 197. Total 3679. Demais conteúdos bônus sem peso; RAND excluído.',needs_review=false
 WHERE product_id='76226';
INSERT INTO public.tom_closing_viewers(user_id)
 SELECT id FROM auth.users WHERE id='80608f94-006d-4f9c-978a-2adf12966476'
 AND lower(email)='contatogipsycocktails@gmail.com'
 ON CONFLICT(user_id) DO NOTHING;
