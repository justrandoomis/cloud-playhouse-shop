
-- 1) Add preorder_enabled column
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS preorder_enabled boolean NOT NULL DEFAULT true;

-- 2) Recreate products_public view to include preorder_enabled and show out-of-stock items that allow preorder
DROP VIEW IF EXISTS public.products_public;
CREATE VIEW public.products_public
WITH (security_invoker = false) AS
SELECT
  id, name, name_ku, name_en,
  description, description_ku, description_en,
  price, image, images, category, stock, barcode, variants,
  video_url, deal_type, preorder_enabled,
  created_at, updated_at
FROM public.products
WHERE is_hidden = false
  AND (stock IS NULL OR stock > 0 OR preorder_enabled = true);

GRANT SELECT ON public.products_public TO authenticated, anon;

-- 3) Preorders table
CREATE TABLE IF NOT EXISTS public.preorders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  product_id uuid NOT NULL,
  product_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  variant_id text,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  delivery_price numeric NOT NULL DEFAULT 0,
  total_price numeric NOT NULL DEFAULT 0,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_address text NOT NULL,
  province text NOT NULL,
  notes text,
  admin_notes text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.preorders TO authenticated;
GRANT ALL ON public.preorders TO service_role;

ALTER TABLE public.preorders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own preorders"
  ON public.preorders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage preorders"
  ON public.preorders FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- updated_at trigger
CREATE TRIGGER trg_preorders_updated_at
  BEFORE UPDATE ON public.preorders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4) Generate preorder number
CREATE OR REPLACE FUNCTION public.generate_preorder_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  counter integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM 4) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.preorders
  WHERE order_number ~ '^PO-[0-9]+$';
  RETURN 'PO-' || LPAD(counter::text, 4, '0');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.generate_preorder_number() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.generate_preorder_number() TO authenticated;

-- 5) create_preorder RPC: validates stock=0 & preorder_enabled, computes price server-side
CREATE OR REPLACE FUNCTION public.create_preorder(
  p_product_id uuid,
  p_variant_id text,
  p_quantity integer,
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_province text,
  p_notes text
)
RETURNS TABLE(order_number text, total_price numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product RECORD;
  v_variant jsonb;
  v_unit_price numeric := 0;
  v_stock integer := 0;
  v_delivery numeric := 0;
  v_exception RECORD;
  v_tier RECORD;
  v_province RECORD;
  v_subtotal numeric;
  v_total numeric;
  v_number text;
  v_snapshot jsonb;
  v_qty integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION 'Invalid quantity';
  END IF;
  v_qty := LEAST(p_quantity, 99);

  SELECT id, name, price, image, category, variants, stock, preorder_enabled, is_hidden
    INTO v_product
  FROM public.products WHERE id = p_product_id;

  IF v_product IS NULL OR v_product.is_hidden THEN
    RAISE EXCEPTION 'Product not available';
  END IF;
  IF COALESCE(v_product.preorder_enabled, false) = false THEN
    RAISE EXCEPTION 'Preorder not enabled for this product';
  END IF;

  v_unit_price := v_product.price;
  v_stock := COALESCE(v_product.stock, 0);

  IF p_variant_id IS NOT NULL AND v_product.variants IS NOT NULL THEN
    SELECT elem INTO v_variant
    FROM jsonb_array_elements(v_product.variants) AS elem
    WHERE elem->>'id' = p_variant_id
    LIMIT 1;
    IF v_variant IS NOT NULL THEN
      v_unit_price := COALESCE((v_variant->>'price')::numeric, v_unit_price);
      v_stock := COALESCE((v_variant->>'stock')::integer, 0);
    END IF;
  END IF;

  -- Only allow preorder when out of stock
  IF v_stock > 0 THEN
    RAISE EXCEPTION 'Product is in stock - use normal order';
  END IF;

  v_subtotal := v_unit_price * v_qty;

  -- Delivery: province exception -> tiers -> province price -> default
  SELECT * INTO v_exception FROM public.delivery_prices
    WHERE province = p_province AND is_exception = true LIMIT 1;
  IF v_exception IS NOT NULL THEN
    v_delivery := v_exception.price;
  ELSE
    SELECT * INTO v_tier FROM public.delivery_tiers
      WHERE min_order_value <= v_subtotal
      ORDER BY min_order_value DESC LIMIT 1;
    IF v_tier IS NOT NULL THEN
      v_delivery := v_tier.delivery_price;
    ELSE
      SELECT * INTO v_province FROM public.delivery_prices
        WHERE province = p_province LIMIT 1;
      v_delivery := COALESCE(v_province.price, 5000);
    END IF;
  END IF;

  v_total := v_subtotal + v_delivery;
  v_number := public.generate_preorder_number();

  v_snapshot := jsonb_build_object(
    'id', v_product.id,
    'name', v_product.name,
    'image', v_product.image,
    'category', v_product.category,
    'variant', v_variant
  );

  INSERT INTO public.preorders(
    order_number, user_id, product_id, product_snapshot, variant_id,
    quantity, unit_price, delivery_price, total_price,
    customer_name, customer_phone, customer_address, province, notes, status
  ) VALUES (
    v_number, auth.uid(), v_product.id, v_snapshot, p_variant_id,
    v_qty, v_unit_price, v_delivery, v_total,
    p_customer_name, p_customer_phone, p_customer_address, p_province, p_notes, 'new'
  );

  RETURN QUERY SELECT v_number, v_total;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_preorder(uuid, text, integer, text, text, text, text, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.create_preorder(uuid, text, integer, text, text, text, text, text) TO authenticated;

-- 6) Cancel preorder
CREATE OR REPLACE FUNCTION public.cancel_user_preorder(p_order_number text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row RECORD;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  SELECT * INTO v_row FROM public.preorders WHERE order_number = p_order_number;
  IF v_row IS NULL THEN RAISE EXCEPTION 'Not found'; END IF;
  IF v_row.user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v_row.status NOT IN ('new','awaiting_stock') THEN RAISE EXCEPTION 'Cannot cancel'; END IF;
  UPDATE public.preorders SET status='cancelled', updated_at=now() WHERE order_number=p_order_number;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cancel_user_preorder(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.cancel_user_preorder(text) TO authenticated;
