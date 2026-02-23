
-- Product Reviews table
CREATE TABLE public.product_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  content TEXT NOT NULL,
  images JSONB DEFAULT '[]'::jsonb,
  video_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  reward_type TEXT, -- null, 'photo', 'video'
  reward_claimed BOOLEAN DEFAULT false,
  admin_note TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id, order_id)
);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- Users can view approved reviews
CREATE POLICY "Anyone can view approved reviews"
  ON public.product_reviews FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

-- Users can create reviews
CREATE POLICY "Users can create reviews"
  ON public.product_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending reviews
CREATE POLICY "Users can update own pending reviews"
  ON public.product_reviews FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending');

-- Admins can manage all reviews
CREATE POLICY "Admins can manage all reviews"
  ON public.product_reviews FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Review Rewards Configuration (admin-controlled)
CREATE TABLE public.review_rewards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reward_key TEXT NOT NULL UNIQUE, -- 'photo_reward', 'video_reward'
  reward_type TEXT NOT NULL DEFAULT 'discount', -- 'discount', 'product'
  discount_percentage NUMERIC DEFAULT 0,
  discount_fixed NUMERIC DEFAULT 0,
  gift_product_id UUID REFERENCES public.products(id),
  description TEXT,
  description_ar TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.review_rewards ENABLE ROW LEVEL SECURITY;

-- Anyone can read active rewards
CREATE POLICY "Anyone can view active rewards"
  ON public.review_rewards FOR SELECT
  USING (true);

-- Only admins can manage rewards
CREATE POLICY "Admins can manage rewards"
  ON public.review_rewards FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

-- User reward claims
CREATE TABLE public.user_reward_claims (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  review_id UUID NOT NULL REFERENCES public.product_reviews(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES public.review_rewards(id),
  coupon_code TEXT,
  gift_product_id UUID REFERENCES public.products(id),
  is_used BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(review_id)
);

ALTER TABLE public.user_reward_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own claims"
  ON public.user_reward_claims FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage claims"
  ON public.user_reward_claims FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "System can create claims"
  ON public.user_reward_claims FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Insert default reward configs
INSERT INTO public.review_rewards (reward_key, reward_type, discount_percentage, description, description_ar)
VALUES 
  ('photo_reward', 'discount', 5, '5% discount for photo review', 'خصم 5% عند إضافة صور للتقييم'),
  ('video_reward', 'discount', 10, '10% discount for video review', 'خصم 10% عند إضافة فيديو للتقييم');

-- Trigger for updated_at
CREATE TRIGGER update_product_reviews_updated_at
  BEFORE UPDATE ON public.product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_review_rewards_updated_at
  BEFORE UPDATE ON public.review_rewards
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for reviews
ALTER PUBLICATION supabase_realtime ADD TABLE public.product_reviews;
