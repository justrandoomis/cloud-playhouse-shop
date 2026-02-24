-- Add storage policy for users to upload review images to their own folder
CREATE POLICY "Users can upload review images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'images' AND
  (storage.foldername(name))[1] = 'reviews' AND
  (storage.foldername(name))[2] = auth.uid()::text AND
  auth.uid() IS NOT NULL
);

-- Tighten video upload: require reviews/{uid} path for non-admins
DROP POLICY IF EXISTS "Authenticated users can upload videos" ON storage.objects;

CREATE POLICY "Users can upload review videos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'videos' AND
  (storage.foldername(name))[1] = 'reviews' AND
  (storage.foldername(name))[2] = auth.uid()::text AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Admins can upload any video"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'videos' AND
  has_role(auth.uid(), 'admin'::app_role)
);