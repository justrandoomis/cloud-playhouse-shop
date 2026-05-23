
-- 1) Secure coupon validation via RPC
CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text, p_total numeric)
RETURNS TABLE (
  is_valid boolean,
  discount numeric,
  type text,
  code text,
  message text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN QUERY SELECT false, 0::numeric, 'percentage'::text, ''::text, 'Unauthorized'::text;
    RETURN;
  END IF;

  SELECT * INTO c FROM public.coupons
   WHERE code = upper(p_code) AND is_active = true
   LIMIT 1;

  IF c IS NULL THEN
    RETURN QUERY SELECT false, 0::numeric, 'percentage'::text, p_code, 'كود غير صالح'::text;
    RETURN;
  END IF;

  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN
    RETURN QUERY SELECT false, 0::numeric, 'percentage'::text, p_code, 'الكوبون منتهي الصلاحية'::text;
    RETURN;
  END IF;

  IF c.max_uses IS NOT NULL AND c.used_count >= c.max_uses THEN
    RETURN QUERY SELECT false, 0::numeric, 'percentage'::text, p_code, 'الكوبون استنفذ عدد الاستخدامات'::text;
    RETURN;
  END IF;

  IF c.min_order IS NOT NULL AND p_total < c.min_order THEN
    RETURN QUERY SELECT false, 0::numeric, 'percentage'::text, p_code, ('الحد الأدنى للطلب ' || c.min_order::text)::text;
    RETURN;
  END IF;

  RETURN QUERY SELECT true, c.discount, c.type, c.code, NULL::text;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.validate_coupon(text, numeric) FROM anon;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO authenticated;

-- 2) Remove broad coupon read access from authenticated users
DROP POLICY IF EXISTS "Authenticated users can view active coupons" ON public.coupons;

-- 3) Restrict reels_likes SELECT to authenticated
DROP POLICY IF EXISTS "Anyone can read likes" ON public.reels_likes;
CREATE POLICY "Authenticated can read likes"
  ON public.reels_likes FOR SELECT
  TO authenticated
  USING (true);

-- 4) Revoke EXECUTE on trigger-only / auth-only definer functions
REVOKE EXECUTE ON FUNCTION public.calculate_order_cost() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
