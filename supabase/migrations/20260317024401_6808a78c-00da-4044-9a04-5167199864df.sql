
CREATE OR REPLACE FUNCTION public.fix_old_orders_cost()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  order_rec RECORD;
  item jsonb;
  calculated_cost numeric;
  product_cost numeric;
  variant_cost numeric;
  variant_id text;
  product_variants jsonb;
  updated_items jsonb;
  updated_item jsonb;
BEGIN
  FOR order_rec IN SELECT id, items FROM orders WHERE total_cost = 0 OR total_cost IS NULL
  LOOP
    calculated_cost := 0;
    updated_items := '[]'::jsonb;
    
    FOR item IN SELECT * FROM jsonb_array_elements(order_rec.items)
    LOOP
      variant_id := item->'selectedVariant'->>'id';
      product_cost := 0;
      
      IF variant_id IS NOT NULL THEN
        SELECT p.variants INTO product_variants FROM products p WHERE p.id = (item->'product'->>'id')::uuid;
        IF product_variants IS NOT NULL THEN
          SELECT COALESCE((elem->>'cost')::numeric, 0) INTO variant_cost
          FROM jsonb_array_elements(product_variants) AS elem WHERE elem->>'id' = variant_id LIMIT 1;
          product_cost := COALESCE(variant_cost, 0);
        END IF;
      ELSE
        SELECT COALESCE(p.cost, 0) INTO product_cost FROM products p WHERE p.id = (item->'product'->>'id')::uuid;
        product_cost := COALESCE(product_cost, 0);
      END IF;
      
      calculated_cost := calculated_cost + product_cost * COALESCE((item->>'quantity')::integer, 1);
      
      -- Update cost in item
      updated_item := jsonb_set(item, '{product,cost}', to_jsonb(product_cost));
      IF variant_id IS NOT NULL AND item->'selectedVariant' IS NOT NULL AND item->'selectedVariant' != 'null'::jsonb THEN
        updated_item := jsonb_set(updated_item, '{selectedVariant,cost}', to_jsonb(product_cost));
      END IF;
      
      updated_items := updated_items || jsonb_build_array(updated_item);
    END LOOP;
    
    UPDATE orders SET total_cost = calculated_cost, items = updated_items WHERE id = order_rec.id;
  END LOOP;
END;
$$;

SELECT fix_old_orders_cost();
DROP FUNCTION public.fix_old_orders_cost();
