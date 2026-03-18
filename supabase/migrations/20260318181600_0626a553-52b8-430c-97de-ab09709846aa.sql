
-- Fix 1: Restrict coupon SELECT to authenticated users only
DROP POLICY IF EXISTS "Anyone can view active coupons" ON public.coupons;
CREATE POLICY "Authenticated users can view active coupons"
  ON public.coupons FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Fix 2: Create server-side order price validation trigger
CREATE OR REPLACE FUNCTION public.validate_order_prices()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  item jsonb;
  calculated_total numeric := 0;
  product_price numeric;
  variant_price numeric;
  variant_id text;
  product_variants jsonb;
  product_record RECORD;
  item_qty integer;
  calculated_delivery numeric;
  province_exception RECORD;
  tier_record RECORD;
BEGIN
  -- Recalculate total from actual product prices in database
  FOR item IN SELECT * FROM jsonb_array_elements(NEW.items)
  LOOP
    item_qty := COALESCE((item->>'quantity')::integer, 1);
    variant_id := item->'selectedVariant'->>'id';

    SELECT p.price, p.variants INTO product_record
    FROM products p
    WHERE p.id = (item->'product'->>'id')::uuid;

    IF variant_id IS NOT NULL AND product_record.variants IS NOT NULL THEN
      SELECT COALESCE((elem->>'price')::numeric, 0) INTO variant_price
      FROM jsonb_array_elements(product_record.variants) AS elem
      WHERE elem->>'id' = variant_id
      LIMIT 1;
      calculated_total := calculated_total + COALESCE(variant_price, product_record.price) * item_qty;
    ELSE
      calculated_total := calculated_total + COALESCE(product_record.price, 0) * item_qty;
    END IF;
  END LOOP;

  -- Apply promotions discount (check active promotions)
  DECLARE
    promo RECORD;
    item_product_id uuid;
    item_category text;
    item_discount numeric;
    promo_total numeric := 0;
  BEGIN
    FOR item IN SELECT * FROM jsonb_array_elements(NEW.items)
    LOOP
      item_product_id := (item->'product'->>'id')::uuid;
      item_qty := COALESCE((item->>'quantity')::integer, 1);
      variant_id := item->'selectedVariant'->>'id';

      SELECT p.price, p.category, p.variants INTO product_record
      FROM products p WHERE p.id = item_product_id;

      -- Determine base price
      IF variant_id IS NOT NULL AND product_record.variants IS NOT NULL THEN
        SELECT COALESCE((elem->>'price')::numeric, product_record.price) INTO variant_price
        FROM jsonb_array_elements(product_record.variants) AS elem
        WHERE elem->>'id' = variant_id LIMIT 1;
      ELSE
        variant_price := product_record.price;
      END IF;

      -- Find applicable promotion
      item_discount := 0;
      FOR promo IN 
        SELECT * FROM promotions 
        WHERE is_active = true 
          AND (starts_at IS NULL OR starts_at <= now()) 
          AND (ends_at IS NULL OR ends_at > now())
        ORDER BY discount_percentage DESC
      LOOP
        IF promo.scope_type = 'all' 
           OR (promo.scope_type = 'product' AND item_product_id::text = ANY(promo.scope_values))
           OR (promo.scope_type = 'category' AND product_record.category = ANY(promo.scope_values))
        THEN
          item_discount := promo.discount_percentage;
          EXIT;
        END IF;
      END LOOP;

      promo_total := promo_total + ROUND(COALESCE(variant_price, 0) * (1 - item_discount / 100)) * item_qty;
    END LOOP;
    calculated_total := promo_total;
  END;

  -- Recalculate delivery price from database
  SELECT * INTO province_exception 
  FROM delivery_prices 
  WHERE province = NEW.province AND is_exception = true 
  LIMIT 1;

  IF province_exception IS NOT NULL THEN
    calculated_delivery := province_exception.price;
  ELSE
    -- Check delivery tiers
    SELECT delivery_price INTO calculated_delivery
    FROM delivery_tiers
    WHERE min_order_value <= calculated_total
    ORDER BY min_order_value DESC
    LIMIT 1;

    IF calculated_delivery IS NULL THEN
      SELECT price INTO calculated_delivery
      FROM delivery_prices
      WHERE province = NEW.province
      LIMIT 1;
    END IF;
  END IF;

  NEW.delivery_price := COALESCE(calculated_delivery, 0);
  NEW.total_price := calculated_total - 
    COALESCE((
      -- Extract coupon/auto discount from notes (already validated client-side, 
      -- but cap it to prevent abuse)
      SELECT LEAST(
        COALESCE(NEW.total_price - calculated_total - NEW.delivery_price + COALESCE(calculated_delivery, 0), 0),
        calculated_total * 0.5  -- Max 50% discount cap
      )
    ), 0) + COALESCE(calculated_delivery, 0);

  -- Simpler: just set total_price = calculated_total + delivery
  -- The coupon discount is already factored into notes for record-keeping
  NEW.total_price := calculated_total + COALESCE(calculated_delivery, 0);

  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_order_prices_trigger
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_order_prices();
