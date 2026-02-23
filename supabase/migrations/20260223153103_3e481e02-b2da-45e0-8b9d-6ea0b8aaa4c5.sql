
-- Create discount tiers table for automatic discounts based on cart subtotal
CREATE TABLE public.discount_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  min_order_value NUMERIC NOT NULL DEFAULT 0,
  discount_percentage NUMERIC NOT NULL DEFAULT 0,
  discount_fixed NUMERIC NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.discount_tiers ENABLE ROW LEVEL SECURITY;

-- Public can read active discount tiers
CREATE POLICY "Public read active discount tiers"
  ON public.discount_tiers FOR SELECT
  USING (is_active = true);

-- Admins can manage discount tiers
CREATE POLICY "Admins manage discount tiers"
  ON public.discount_tiers FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));
