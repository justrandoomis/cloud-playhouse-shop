-- Recreate products_public view WITHOUT security_invoker
-- This allows regular users to read products through the view
-- while the base table remains admin-only (protecting cost column)
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public AS
SELECT 
  id,
  name,
  name_ku,
  name_en,
  description,
  description_ku,
  description_en,
  price,
  image,
  images,
  category,
  stock,
  barcode,
  variants,
  video_url,
  deal_type,
  created_at,
  updated_at
FROM public.products
WHERE is_hidden = false;