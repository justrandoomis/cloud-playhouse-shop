
-- Drop and recreate the view with deal_type column
DROP VIEW IF EXISTS public.products_public;

CREATE VIEW public.products_public AS
SELECT 
  id, name, name_ku, name_en, 
  description, description_ku, description_en,
  price, image, images, category, stock, barcode, 
  variants, video_url, deal_type,
  created_at, updated_at
FROM public.products;
