
CREATE OR REPLACE FUNCTION public.deduct_stock(p_product_id uuid, p_quantity integer, p_variant_id text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $$
DECLARE
  current_stock integer;
  current_variants jsonb;
  updated_variants jsonb;
  calling_role text;
BEGIN
  -- Allow service_role (edge functions) or authenticated users
  calling_role := current_setting('request.jwt.claims', true)::json->>'role';
  IF calling_role IS DISTINCT FROM 'service_role' AND auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_variant_id IS NOT NULL THEN
    SELECT variants INTO current_variants FROM products WHERE id = p_product_id;
    IF current_variants IS NOT NULL THEN
      SELECT jsonb_agg(
        CASE
          WHEN elem->>'id' = p_variant_id THEN
            jsonb_set(elem, '{stock}', to_jsonb(GREATEST(0, COALESCE((elem->>'stock')::integer, 0) - p_quantity)))
          ELSE elem
        END
      ) INTO updated_variants
      FROM jsonb_array_elements(current_variants) AS elem;
      
      UPDATE products SET variants = updated_variants WHERE id = p_product_id;
    END IF;
  ELSE
    UPDATE products SET stock = GREATEST(0, COALESCE(stock, 0) - p_quantity) WHERE id = p_product_id;
  END IF;
END;
$$;
