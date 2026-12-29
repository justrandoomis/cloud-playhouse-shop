-- For an isolated PostgreSQL fixture only. Requires a test auth.users row
-- 00000000-0000-4000-8000-000000000001, the checkout migration and service_role.
BEGIN;
SET LOCAL ROLE service_role;
DO $test$
DECLARE
  customer uuid := '00000000-0000-4000-8000-000000000001';
  a uuid := '00000000-0000-4000-8000-000000000002';
  b uuid := '00000000-0000-4000-8000-000000000003';
  coupon_id uuid := '00000000-0000-4000-8000-000000000004';
  base jsonb;
  red jsonb;
  quote jsonb;
  coupon jsonb;
  new_id uuid;
  invalid_line jsonb;
BEGIN
  ASSERT NOT has_function_privilege('anon', 'public.commit_checkout(uuid,jsonb,jsonb)', 'EXECUTE');
  ASSERT NOT has_function_privilege('authenticated', 'public.commit_checkout(uuid,jsonb,jsonb)', 'EXECUTE');
  ASSERT has_function_privilege('service_role', 'public.commit_checkout(uuid,jsonb,jsonb)', 'EXECUTE');

  INSERT INTO public.products(id, name, category, price, cost, stock, variants) VALUES
    (a, 'A', 'toy', 100, 50, 4, '[]'),
    (b, 'B', 'toy', 120, 60, 0, '[{"id":"blue","stock":8},{"id":"red","stock":2,"price":150}]');
  INSERT INTO public.coupons(id, code, type, discount, max_uses, min_order)
    VALUES (coupon_id, 'QA-CHECKOUT', 'fixed', 10, 1, 300);

  base := jsonb_build_object('product', jsonb_build_object('id', a, 'price', 100), 'quantity', 1);
  red := jsonb_build_object('product', jsonb_build_object('id', b, 'price', 130, 'originalPrice', 150),
    'selectedVariant', jsonb_build_object('id', 'red'), 'quantity', 1);
  coupon := jsonb_build_object('id', coupon_id, 'code', 'QA-CHECKOUT', 'discount', 10, 'type', 'fixed');
  quote := jsonb_build_object('order_number','QA-1', 'customer_name','Example', 'customer_phone','test',
    'customer_address','Example', 'province','Example', 'notes','test', 'delivery_price',0,
    'total_price',320, 'total_cost',160, 'status','shipped', 'user_id',a, 'items',jsonb_build_array(red,base,base));

  -- Late insert failure must undo both stock and coupon changes.
  BEGIN
    PERFORM public.commit_checkout(customer, quote - 'customer_name', coupon);
    RAISE EXCEPTION 'Expected insert failure';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  ASSERT (SELECT used_count FROM public.coupons WHERE id = coupon_id) = 0;
  ASSERT (SELECT stock FROM public.products WHERE id = a) = 4;
  ASSERT (SELECT variants #>> '{1,stock}' FROM public.products WHERE id = b) = '2';

  new_id := public.commit_checkout(customer, quote, coupon);
  ASSERT (SELECT status = 'pending' AND user_id = customer FROM public.orders WHERE id = new_id);
  ASSERT (SELECT used_count FROM public.coupons WHERE id = coupon_id) = 1;
  ASSERT (SELECT stock FROM public.products WHERE id = a) = 2;
  ASSERT (SELECT variants #>> '{1,stock}' FROM public.products WHERE id = b) = '1';
  ASSERT (SELECT variants #>> '{0,stock}' FROM public.products WHERE id = b) = '8';

  quote := quote || '{"order_number":"QA-2"}';
  BEGIN
    PERFORM public.commit_checkout(customer, quote, coupon);
    RAISE EXCEPTION 'Expected exhausted coupon';
  EXCEPTION WHEN SQLSTATE 'PT409' THEN NULL;
  END;

  -- Reject missing variants, stale prices, repeated overstock and variant shortages.
  FOREACH invalid_line IN ARRAY ARRAY[
    jsonb_set(red, '{selectedVariant,id}', '"missing"'),
    jsonb_set(red, '{product,originalPrice}', '140'),
    jsonb_set(base, '{quantity}', '2'),
    jsonb_set(red, '{quantity}', '2')
  ] LOOP
    BEGIN
      PERFORM public.commit_checkout(customer, quote || jsonb_build_object('items',jsonb_build_array(base,invalid_line)));
      RAISE EXCEPTION 'Expected stock or price conflict';
    EXCEPTION WHEN SQLSTATE 'PT409' THEN NULL;
    END;
  END LOOP;
  ASSERT (SELECT count(*) FROM public.orders WHERE order_number = 'QA-2') = 0;
  ASSERT (SELECT stock FROM public.products WHERE id = a) = 2;
  ASSERT (SELECT variants #>> '{1,stock}' FROM public.products WHERE id = b) = '1';
  ASSERT (SELECT used_count FROM public.coupons WHERE id = coupon_id) = 1;

  PERFORM public.commit_checkout(customer, quote || '{"total_price":330}');
  ASSERT (SELECT stock FROM public.products WHERE id = a) = 0;
  ASSERT (SELECT variants #>> '{1,stock}' FROM public.products WHERE id = b) = '0';
END;
$test$;
ROLLBACK;
