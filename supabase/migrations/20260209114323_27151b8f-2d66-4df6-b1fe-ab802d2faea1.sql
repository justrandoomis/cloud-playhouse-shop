
-- Remove the admin-only SELECT policy that blocks public access
DROP POLICY IF EXISTS "Only admins can view all product fields" ON public.products;

-- Remove duplicate admin ALL policy (individual INSERT/UPDATE/DELETE already exist)
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;

-- Ensure public read policy exists as PERMISSIVE
DROP POLICY IF EXISTS "Public read access to products" ON public.products;
CREATE POLICY "Public read access to products"
  ON public.products FOR SELECT
  USING (true);
