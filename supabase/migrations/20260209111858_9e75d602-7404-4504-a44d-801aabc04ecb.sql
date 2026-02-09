
-- 1. Fix product cost exposure: create public view without cost column
CREATE VIEW public.products_public
WITH (security_invoker = on) AS
SELECT id, name, name_ku, name_en, description, description_ku, description_en,
       price, image, images, category, stock, barcode, variants, created_at, updated_at
FROM public.products;

-- Drop permissive public SELECT policy on base products table
DROP POLICY IF EXISTS "Anyone can view products" ON public.products;

-- Only admins can SELECT from base table (which includes cost)
CREATE POLICY "Only admins can view all product fields"
ON public.products FOR SELECT
USING (has_role(auth.uid(), 'admin'));

-- 2. Fix customers table: remove public access (contains PII)
DROP POLICY IF EXISTS "Anyone can view customers" ON public.customers;

-- 3. Fix has_role: add null check for safety
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _user_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
END;
$$;

-- 4. Fix storage: allow authenticated users to upload support images
CREATE POLICY "Authenticated users can upload support images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'images' AND
  (storage.foldername(name))[1] = 'support' AND
  auth.uid() IS NOT NULL
);
