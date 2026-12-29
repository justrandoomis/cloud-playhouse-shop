-- One PostgREST invocation is a single transaction. Only create-order may
-- supply the verified account and the server-priced order document.
CREATE FUNCTION public.commit_checkout(
  p_user_id uuid,
  p_order jsonb,
  p_coupon jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  line jsonb;
  product_id uuid;
  variant_id text;
  qty integer;
  stock_left integer;
  base_price numeric;
  current_variants jsonb;
  variant jsonb;
  variant_index integer;
  subtotal numeric := 0;
  order_id uuid;
BEGIN
  IF p_user_id IS NULL OR jsonb_typeof(p_order->'items') IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_order->'items') = 0 THEN
    RAISE EXCEPTION 'Invalid checkout' USING ERRCODE = '22023';
  END IF;

  -- Acquire product locks in UUID order, regardless of cart order.
  -- Repeated lines see the prior deduction in this same transaction.
  FOR line IN
    SELECT item FROM jsonb_array_elements(p_order->'items') AS lines(item)
    ORDER BY (item #>> '{product,id}')::uuid, item #>> '{selectedVariant,id}'
  LOOP
    product_id := (line #>> '{product,id}')::uuid;
    variant_id := line #>> '{selectedVariant,id}';
    qty := (line->>'quantity')::integer;
    IF product_id IS NULL OR qty IS NULL OR qty <= 0 THEN
      RAISE EXCEPTION 'Invalid checkout line' USING ERRCODE = '22023';
    END IF;

    SELECT p.stock, p.price, p.variants INTO stock_left, base_price, current_variants
      FROM public.products AS p WHERE p.id = product_id AND NOT p.is_hidden
      FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product unavailable' USING ERRCODE = 'PT409';
    END IF;

    IF variant_id IS NOT NULL THEN
      SELECT v.value, v.position - 1 INTO variant, variant_index
        FROM jsonb_array_elements(current_variants) WITH ORDINALITY AS v(value, position)
        WHERE v.value->>'id' = variant_id LIMIT 1;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant unavailable' USING ERRCODE = 'PT409';
      END IF;
      stock_left := (variant->>'stock')::integer;
      base_price := coalesce((variant->>'price')::numeric, base_price);
    END IF;

    IF stock_left IS NULL OR stock_left < qty OR base_price IS DISTINCT FROM
       coalesce(line #>> '{product,originalPrice}', line #>> '{product,price}')::numeric THEN
      RAISE EXCEPTION 'Price or availability changed' USING ERRCODE = 'PT409';
    END IF;

    IF variant_id IS NULL THEN
      UPDATE public.products SET stock = stock_left - qty WHERE id = product_id;
    ELSE
      UPDATE public.products SET variants = jsonb_set(
        current_variants, ARRAY[variant_index::text, 'stock'], to_jsonb(stock_left - qty)
      ) WHERE id = product_id;
    END IF;
    subtotal := subtotal + (line #>> '{product,price}')::numeric * qty;
  END LOOP;

  -- UPDATE rechecks its predicate after waiting for another buyer's lock.
  IF p_coupon IS NOT NULL THEN
    UPDATE public.coupons AS c
       SET used_count = c.used_count + 1
     WHERE c.id = (p_coupon->>'id')::uuid
       AND c.code = p_coupon->>'code' AND c.is_active
       AND c.type = p_coupon->>'type' AND c.discount = (p_coupon->>'discount')::numeric
       AND (c.expires_at IS NULL OR c.expires_at > clock_timestamp())
       AND (c.max_uses IS NULL OR c.used_count < c.max_uses)
       AND (c.min_order IS NULL OR c.min_order <= subtotal);
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon changed' USING ERRCODE = 'PT409';
    END IF;
  END IF;

  -- Preserve the own-account insert rule. Never read a user ID or status
  -- from the order document. The existing auth.users FK and triggers apply.
  INSERT INTO public.orders (
    user_id, order_number, customer_name, customer_phone, customer_address,
    province, delivery_price, notes, status, total_price, total_cost, items
  ) VALUES (
    p_user_id, p_order->>'order_number', p_order->>'customer_name',
    p_order->>'customer_phone', p_order->>'customer_address', p_order->>'province',
    (p_order->>'delivery_price')::numeric, p_order->>'notes', 'pending',
    (p_order->>'total_price')::numeric, (p_order->>'total_cost')::numeric, p_order->'items'
  ) RETURNING id INTO order_id;
  RETURN order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.commit_checkout(uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.commit_checkout(uuid, jsonb, jsonb) TO service_role;
