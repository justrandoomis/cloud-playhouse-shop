
-- Add is_hidden and shelf_code columns to products
ALTER TABLE public.products ADD COLUMN is_hidden boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN shelf_code text DEFAULT NULL;

-- Recreate the products_public view to exclude hidden products
CREATE OR REPLACE VIEW public.products_public
WITH (security_invoker=on) AS
SELECT 
  id, name, name_ku, name_en, 
  description, description_ku, description_en,
  price, image, images, category, stock, barcode,
  variants, video_url, deal_type, created_at, updated_at
FROM public.products
WHERE is_hidden = false;
