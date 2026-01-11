-- Add translation columns for products
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS name_ku text,
ADD COLUMN IF NOT EXISTS name_en text,
ADD COLUMN IF NOT EXISTS description_ku text,
ADD COLUMN IF NOT EXISTS description_en text;

-- Add translation columns for categories
ALTER TABLE public.categories
ADD COLUMN IF NOT EXISTS name_ku text,
ADD COLUMN IF NOT EXISTS name_en text;

-- Update existing products to copy Arabic name to translated fields
UPDATE public.products SET name_ku = name, name_en = name WHERE name_ku IS NULL;
UPDATE public.products SET description_ku = description, description_en = description WHERE description_ku IS NULL;