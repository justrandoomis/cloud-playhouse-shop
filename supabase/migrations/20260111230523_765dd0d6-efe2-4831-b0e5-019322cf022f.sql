-- Create music table for admin uploaded tracks
CREATE TABLE public.music_tracks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.music_tracks ENABLE ROW LEVEL SECURITY;

-- Everyone can view active tracks
CREATE POLICY "Anyone can view active music tracks"
ON public.music_tracks
FOR SELECT
USING (is_active = true);

-- Admin can manage tracks (using has_role function)
CREATE POLICY "Admins can manage music tracks"
ON public.music_tracks
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create storage bucket for music files
INSERT INTO storage.buckets (id, name, public) VALUES ('music', 'music', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for music bucket
CREATE POLICY "Anyone can view music files"
ON storage.objects FOR SELECT
USING (bucket_id = 'music');

CREATE POLICY "Admins can upload music files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'music' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can delete music files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'music' AND
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);