
-- 1. Delivery tiers table (tiered pricing based on order value)
CREATE TABLE public.delivery_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  min_order_value NUMERIC NOT NULL DEFAULT 0,
  delivery_price NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read delivery tiers" ON public.delivery_tiers FOR SELECT USING (true);
CREATE POLICY "Admins insert delivery tiers" ON public.delivery_tiers FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update delivery tiers" ON public.delivery_tiers FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete delivery tiers" ON public.delivery_tiers FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Insert default tiers
INSERT INTO public.delivery_tiers (min_order_value, delivery_price) VALUES
  (0, 5000),
  (25000, 3000),
  (50000, 2000),
  (100000, 0);

-- 2. Add is_exception flag to delivery_prices for province-specific overrides
ALTER TABLE public.delivery_prices ADD COLUMN IF NOT EXISTS is_exception BOOLEAN DEFAULT false;

-- 3. Add image_url column to support_messages (needed for image attachments)
ALTER TABLE public.support_messages ADD COLUMN IF NOT EXISTS image_url TEXT;

-- 4. Ensure admins can view all profiles (registered users)
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Ensure users can view their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);

-- Ensure users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
