INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('workshop-speakers', 'workshop-speakers', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('workshop-posters', 'workshop-posters', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']);

CREATE POLICY "Admins can upload workshop images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('workshop-speakers', 'workshop-posters') AND (SELECT public.is_admin()));

CREATE POLICY "Admins can select workshop images"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('workshop-speakers', 'workshop-posters') AND (SELECT public.is_admin()));

CREATE POLICY "Admins can delete workshop images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id IN ('workshop-speakers', 'workshop-posters') AND (SELECT public.is_admin()));
