-- Create storage bucket for images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('images', 'images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for images bucket
CREATE POLICY "Anyone can view images"
ON storage.objects FOR SELECT
USING (bucket_id = 'images');

CREATE POLICY "Admins can upload images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'images' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'images' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete images"
ON storage.objects FOR DELETE
USING (bucket_id = 'images' AND has_role(auth.uid(), 'admin'));

-- Create support_messages table for chat support
CREATE TABLE public.support_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  user_name TEXT,
  user_phone TEXT,
  message TEXT NOT NULL,
  is_from_admin BOOLEAN NOT NULL DEFAULT false,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on support_messages
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for support_messages
CREATE POLICY "Users can view their own messages"
ON public.support_messages FOR SELECT
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can send messages"
ON public.support_messages FOR INSERT
WITH CHECK (
  (auth.uid() = user_id AND is_from_admin = false) OR 
  (has_role(auth.uid(), 'admin') AND is_from_admin = true)
);

CREATE POLICY "Admins can manage all messages"
ON public.support_messages FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- Add link_type and link_product_id to banners for linking to products/coupons
ALTER TABLE public.banners 
ADD COLUMN link_type TEXT DEFAULT 'url',
ADD COLUMN link_product_id UUID,
ADD COLUMN coupon_code TEXT;

-- Enable realtime for support messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_messages;