
ALTER TABLE public.products ADD COLUMN deal_type text DEFAULT NULL;
COMMENT ON COLUMN public.products.deal_type IS 'Product deal type: super_deals or choice';
