
-- 1. Fix orders INSERT policy to allow admin manual order creation
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;

CREATE POLICY "Users can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    OR
    has_role(auth.uid(), 'admin'::app_role)
  );

-- 2. Fix generate_special_order_number with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.generate_special_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM 4) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.special_orders;
  
  new_number := 'SO-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;

-- 3. Fix generate_invoice_number with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 5) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.manual_invoices;
  
  new_number := 'INV-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;
