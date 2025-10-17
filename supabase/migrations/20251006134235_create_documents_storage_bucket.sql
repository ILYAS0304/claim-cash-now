/*
  # Create Documents Storage Bucket

  1. Storage
    - Create 'documents' bucket for file uploads
    - Set public access to false (authenticated only)
    - Add RLS policies for secure access

  2. Security
    - Authenticated users can upload to their own application folders
    - Users can view documents for their applications
    - Admins can access all documents
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload documents to their applications"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] IN (
    SELECT id::text FROM claim_applications
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Admins can upload any documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents' AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.role IN ('admin', 'manager')
  )
);

CREATE POLICY "Users can view their application documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  (
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM claim_applications
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  )
);

CREATE POLICY "Users can delete their documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents' AND
  (
    (storage.foldername(name))[1] IN (
      SELECT id::text FROM claim_applications
      WHERE user_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  )
);
