
-- Create reels_comments table
CREATE TABLE public.reels_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL DEFAULT 'مستخدم',
  content TEXT NOT NULL,
  parent_id UUID REFERENCES public.reels_comments(id) ON DELETE CASCADE,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reels_likes table
CREATE TABLE public.reels_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT,
  comment_id UUID REFERENCES public.reels_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(product_id, user_id),
  UNIQUE(comment_id, user_id)
);

-- Enable RLS
ALTER TABLE public.reels_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reels_likes ENABLE ROW LEVEL SECURITY;

-- Comments policies: anyone can read, authenticated can insert, owners can update/delete
CREATE POLICY "Anyone can read comments" ON public.reels_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can add comments" ON public.reels_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON public.reels_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON public.reels_comments FOR DELETE USING (auth.uid() = user_id);

-- Likes policies: anyone can read, authenticated can insert/delete own
CREATE POLICY "Anyone can read likes" ON public.reels_likes FOR SELECT USING (true);
CREATE POLICY "Authenticated users can add likes" ON public.reels_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own likes" ON public.reels_likes FOR DELETE USING (auth.uid() = user_id);

-- Updated_at trigger for comments
CREATE TRIGGER update_reels_comments_updated_at
  BEFORE UPDATE ON public.reels_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
