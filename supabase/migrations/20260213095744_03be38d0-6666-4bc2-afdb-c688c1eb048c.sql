
-- Fix: products_public view needs to bypass RLS to show public fields (excluding cost)
-- Use default security definer behavior so anon/authenticated can read via the view
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public AS
SELECT id, name, name_ku, name_en, description, description_ku, description_en,
       price, image, images, category, stock, barcode, variants, video_url, created_at, updated_at
FROM public.products;

GRANT SELECT ON public.products_public TO authenticated, anon;
