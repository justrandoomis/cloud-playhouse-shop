
-- Add video_url column if it doesn't exist
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS video_url TEXT;

-- Drop and recreate the products_public view
DROP VIEW IF EXISTS public.products_public;
CREATE VIEW public.products_public AS
SELECT id, name, name_ku, name_en, description, description_ku, description_en, price, image, images, category, stock, barcode, variants, video_url, created_at, updated_at
FROM public.products;
