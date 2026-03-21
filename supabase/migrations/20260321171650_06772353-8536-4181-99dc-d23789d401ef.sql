
-- Recalculate stock for all products based on active orders
-- Step 1: Deduct main product stock based on non-variant order items
UPDATE products p
SET stock = GREATEST(0, COALESCE(p.stock, 0) - sub.total_ordered)
FROM (
  SELECT 
    (item->'product'->>'id')::uuid as product_id,
    SUM((item->>'quantity')::int) as total_ordered
  FROM orders o,
    jsonb_array_elements(o.items) AS item
  WHERE o.status NOT IN ('cancelled', 'returned')
    AND (item->'selectedVariant' IS NULL OR item->'selectedVariant' = 'null'::jsonb OR item->'selectedVariant'->>'id' IS NULL)
  GROUP BY (item->'product'->>'id')::uuid
) sub
WHERE p.id = sub.product_id;

-- Step 2: Deduct variant stock based on variant order items
WITH variant_orders AS (
  SELECT 
    (item->'product'->>'id')::uuid as product_id,
    item->'selectedVariant'->>'id' as variant_id,
    SUM((item->>'quantity')::int) as total_ordered
  FROM orders o,
    jsonb_array_elements(o.items) AS item
  WHERE o.status NOT IN ('cancelled', 'returned')
    AND item->'selectedVariant' IS NOT NULL 
    AND item->'selectedVariant' != 'null'::jsonb
    AND item->'selectedVariant'->>'id' IS NOT NULL
  GROUP BY (item->'product'->>'id')::uuid, item->'selectedVariant'->>'id'
)
UPDATE products p
SET variants = (
  SELECT jsonb_agg(
    CASE 
      WHEN vo.variant_id IS NOT NULL AND elem->>'id' = vo.variant_id THEN
        jsonb_set(elem, '{stock}', to_jsonb(GREATEST(0, COALESCE((elem->>'stock')::integer, 0) - vo.total_ordered)))
      ELSE elem
    END
  )
  FROM jsonb_array_elements(p.variants) AS elem
  LEFT JOIN variant_orders vo ON vo.product_id = p.id AND vo.variant_id = elem->>'id'
)
WHERE p.id IN (SELECT product_id FROM variant_orders)
  AND p.variants IS NOT NULL;

-- Step 3: Recalculate total_cost for all existing orders by triggering the trigger
-- We do a no-op update to fire the trigger
UPDATE orders SET updated_at = now();
