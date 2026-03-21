
CREATE OR REPLACE FUNCTION public.restore_stock(p_product_id uuid, p_quantity integer, p_variant_id text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  current_variants jsonb;
  updated_variants jsonb;
  calling_role text;
BEGIN
  calling_role := current_setting('request.jwt.claims', true)::json->>'role';
  IF calling_role IS DISTINCT FROM 'service_role' AND NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_variant_id IS NOT NULL THEN
    SELECT variants INTO current_variants FROM products WHERE id = p_product_id;
    IF current_variants IS NOT NULL THEN
      SELECT jsonb_agg(
        CASE
          WHEN elem->>'id' = p_variant_id THEN
            jsonb_set(elem, '{stock}', to_jsonb(COALESCE((elem->>'stock')::integer, 0) + p_quantity))
          ELSE elem
        END
      ) INTO updated_variants
      FROM jsonb_array_elements(current_variants) AS elem;
      
      UPDATE products SET variants = updated_variants WHERE id = p_product_id;
    END IF;
  ELSE
    UPDATE products SET stock = COALESCE(stock, 0) + p_quantity WHERE id = p_product_id;
  END IF;
END;
$$;
