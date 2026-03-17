
CREATE OR REPLACE FUNCTION public.calculate_order_cost()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  item jsonb;
  calculated_cost numeric := 0;
  product_cost numeric;
  variant_cost numeric;
  variant_id text;
  product_variants jsonb;
BEGIN
  FOR item IN SELECT * FROM jsonb_array_elements(NEW.items)
  LOOP
    variant_id := item->'selectedVariant'->>'id';
    
    IF variant_id IS NOT NULL THEN
      SELECT p.variants INTO product_variants
      FROM products p
      WHERE p.id = (item->'product'->>'id')::uuid;
      
      IF product_variants IS NOT NULL THEN
        SELECT COALESCE((elem->>'cost')::numeric, 0) INTO variant_cost
        FROM jsonb_array_elements(product_variants) AS elem
        WHERE elem->>'id' = variant_id
        LIMIT 1;
        
        calculated_cost := calculated_cost + COALESCE(variant_cost, 0) * COALESCE((item->>'quantity')::integer, 1);
      END IF;
    ELSE
      SELECT COALESCE(p.cost, 0) INTO product_cost
      FROM products p
      WHERE p.id = (item->'product'->>'id')::uuid;
      
      calculated_cost := calculated_cost + COALESCE(product_cost, 0) * COALESCE((item->>'quantity')::integer, 1);
    END IF;
  END LOOP;
  
  NEW.total_cost := calculated_cost;
  
  NEW.items := (
    SELECT jsonb_agg(
      jsonb_set(
        jsonb_set(
          elem,
          '{product,cost}',
          COALESCE(
            (SELECT to_jsonb(COALESCE(p.cost, 0)) FROM products p WHERE p.id = (elem->'product'->>'id')::uuid),
            '0'::jsonb
          )
        ),
        '{selectedVariant}',
        CASE 
          WHEN elem->'selectedVariant' IS NOT NULL AND elem->'selectedVariant' != 'null'::jsonb THEN
            jsonb_set(
              elem->'selectedVariant',
              '{cost}',
              COALESCE(
                (
                  SELECT to_jsonb(COALESCE((v->>'cost')::numeric, 0))
                  FROM products p2, jsonb_array_elements(p2.variants) AS v
                  WHERE p2.id = (elem->'product'->>'id')::uuid
                    AND v->>'id' = elem->'selectedVariant'->>'id'
                  LIMIT 1
                ),
                '0'::jsonb
              )
            )
          ELSE COALESCE(elem->'selectedVariant', 'null'::jsonb)
        END
      )
    )
    FROM jsonb_array_elements(NEW.items) AS elem
  );
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_calculate_order_cost
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_order_cost();
