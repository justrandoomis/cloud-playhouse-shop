CREATE OR REPLACE FUNCTION public.create_preorder(p_product_id uuid, p_variant_id text, p_quantity integer, p_customer_name text, p_customer_phone text, p_customer_address text, p_province text, p_notes text)
 RETURNS TABLE(order_number text, total_price numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_product RECORD;
  v_variant jsonb;
  v_unit_price numeric := 0;
  v_stock integer := 0;
  v_delivery numeric := 0;
  v_exception RECORD;
  v_tier RECORD;
  v_tiers_count integer := 0;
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

  IF v_stock > 0 THEN
    RAISE EXCEPTION 'Product is in stock - use normal order';
  END IF;

  v_subtotal := v_unit_price * v_qty;

  -- Delivery pricing (must match client logic in useDeliveryPrices.getDeliveryPrice):
  -- 1) Province exception wins.
  -- 2) Else if tiers exist: use highest tier whose min_order_value <= subtotal,
  --    BUT if subtotal is below the smallest tier, fall back to the smallest tier (not province price).
  -- 3) Else use province-specific price, defaulting to 5000.
  SELECT * INTO v_exception FROM public.delivery_prices
    WHERE province = p_province AND is_exception = true LIMIT 1;

  IF v_exception IS NOT NULL THEN
    v_delivery := v_exception.price;
  ELSE
    SELECT COUNT(*) INTO v_tiers_count FROM public.delivery_tiers;
    IF v_tiers_count > 0 THEN
      SELECT * INTO v_tier FROM public.delivery_tiers
        WHERE min_order_value <= v_subtotal
        ORDER BY min_order_value DESC LIMIT 1;
      IF v_tier IS NULL THEN
        SELECT * INTO v_tier FROM public.delivery_tiers
          ORDER BY min_order_value ASC LIMIT 1;
      END IF;
      v_delivery := COALESCE(v_tier.delivery_price, 5000);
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
$function$;