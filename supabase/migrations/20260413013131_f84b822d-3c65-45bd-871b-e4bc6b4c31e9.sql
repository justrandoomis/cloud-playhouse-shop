
-- Create global_chat_messages table
CREATE TABLE public.global_chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  user_name TEXT NOT NULL DEFAULT 'مستخدم',
  avatar_url TEXT,
  message TEXT,
  media_url TEXT,
  media_type TEXT, -- 'image', 'video', 'gif', 'voice'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.global_chat_messages ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can read all chat messages"
ON public.global_chat_messages FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can send messages"
ON public.global_chat_messages FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own messages"
ON public.global_chat_messages FOR DELETE
TO authenticated
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can manage all chat messages"
ON public.global_chat_messages FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.global_chat_messages;

-- Create instagram_follows table
CREATE TABLE public.instagram_follows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  confirmed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.instagram_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own follow status"
ON public.instagram_follows FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can confirm follow"
ON public.instagram_follows FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all follows"
ON public.instagram_follows FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
