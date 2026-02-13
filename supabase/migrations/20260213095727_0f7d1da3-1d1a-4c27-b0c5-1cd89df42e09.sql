
-- 1. Fix product cost exposure: restrict base table SELECT to admins only
DROP POLICY IF EXISTS "Public read access to products" ON public.products;

CREATE POLICY "Admins can read all product fields"
  ON public.products FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 2. Recreate products_public view with security_invoker (fixes SECURITY DEFINER view warning)
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public
WITH (security_invoker = on) AS
SELECT id, name, name_ku, name_en, description, description_ku, description_en,
       price, image, images, category, stock, barcode, variants, video_url, created_at, updated_at
FROM public.products;

GRANT SELECT ON public.products_public TO authenticated, anon;

-- 3. Fix special_orders: add INSERT policy for authenticated users
CREATE POLICY "Authenticated users can create special orders"
  ON public.special_orders FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- 4. Fix orders: tighten INSERT to require authenticated user_id
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;

CREATE POLICY "Users can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 5. Fix increment_coupon_usage RPC: add authentication check
CREATE OR REPLACE FUNCTION public.increment_coupon_usage(coupon_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.coupons
  SET used_count = used_count + 1
  WHERE code = coupon_code
    AND is_active = true
    AND (max_uses IS NULL OR used_count < max_uses)
    AND (expires_at IS NULL OR expires_at > now());
END;
$$;
