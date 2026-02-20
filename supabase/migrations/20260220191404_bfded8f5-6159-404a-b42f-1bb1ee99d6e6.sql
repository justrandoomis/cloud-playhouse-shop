-- Fix 1: Videos storage - restrict delete to owner or admin
DROP POLICY IF EXISTS "Authenticated users can delete videos" ON storage.objects;

CREATE POLICY "Users can delete own videos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'videos' AND 
  auth.uid() = owner
);

CREATE POLICY "Admins can delete any video"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'videos' AND 
  public.has_role(auth.uid(), 'admin'::public.app_role)
);

-- Fix 2: Restrict reels_comments to authenticated users only
DROP POLICY IF EXISTS "Anyone can read comments" ON public.reels_comments;

CREATE POLICY "Authenticated users can read comments"
ON public.reels_comments FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Fix 3: Add auth checks to number generation functions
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
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT COALESCE(MAX(CAST(SUBSTRING(order_number FROM 4) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.special_orders;
  
  new_number := 'SO-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;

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
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Forbidden - Admin access required';
  END IF;

  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 5) AS INTEGER)), 0) + 1
  INTO counter
  FROM public.manual_invoices;
  
  new_number := 'INV-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$;