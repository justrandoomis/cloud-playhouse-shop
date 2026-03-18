
-- Drop the validate_order_prices trigger since the edge function now handles server-side validation
DROP TRIGGER IF EXISTS validate_order_prices_trigger ON public.orders;
DROP FUNCTION IF EXISTS public.validate_order_prices();
