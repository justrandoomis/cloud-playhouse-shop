CREATE OR REPLACE VIEW public.products_public WITH (security_invoker = false) AS
SELECT id, name, name_ku, name_en, description, description_ku, description_en,
       price, image, images, category, stock, barcode, variants, video_url, deal_type,
       created_at, updated_at
FROM products
WHERE is_hidden = false
  AND (stock IS NULL OR stock > 0);