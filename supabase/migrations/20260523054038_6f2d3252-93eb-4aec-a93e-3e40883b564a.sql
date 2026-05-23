
DROP FUNCTION IF EXISTS public.cancel_user_order(uuid);

CREATE OR REPLACE FUNCTION public.cancel_user_order(p_order_number text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  item jsonb;
  v_product_id uuid;
  v_variant_id text;
  v_qty integer;
  v_variants jsonb;
  v_updated_variants jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE order_number = p_order_number;

  IF v_order IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Cannot cancel order';
  END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(v_order.items) LOOP
    v_product_id := (item->'product'->>'id')::uuid;
    v_qty := COALESCE((item->>'quantity')::integer, 1);
    v_variant_id := item->'selectedVariant'->>'id';
    IF v_product_id IS NULL THEN CONTINUE; END IF;

    IF v_variant_id IS NOT NULL THEN
      SELECT variants INTO v_variants FROM products WHERE id = v_product_id;
      IF v_variants IS NOT NULL THEN
        SELECT jsonb_agg(
          CASE WHEN elem->>'id' = v_variant_id
            THEN jsonb_set(elem, '{stock}', to_jsonb(COALESCE((elem->>'stock')::integer,0) + v_qty))
            ELSE elem END
        ) INTO v_updated_variants
        FROM jsonb_array_elements(v_variants) AS elem;
        UPDATE products SET variants = v_updated_variants WHERE id = v_product_id;
      END IF;
    ELSE
      UPDATE products SET stock = COALESCE(stock,0) + v_qty WHERE id = v_product_id;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET status = 'cancelled', updated_at = now()
  WHERE order_number = p_order_number;
END;
$$;
