/*
  # Fix Admin RLS Policies for Full Access

  1. RLS Policies
    - Enable admins to view all claim applications
    - Allow admins full CRUD access to all records
    - Maintain user restrictions for claimants
  
  2. Security
    - Admins identified by profiles.role = 'admin'
    - Claimants can only access their own records
    - Authenticated users only
*/

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "claims_select_own" ON claim_applications;
DROP POLICY IF EXISTS "claims_insert_own" ON claim_applications;
DROP POLICY IF EXISTS "claims_update_own" ON claim_applications;

-- Create comprehensive RLS policies for claim_applications
CREATE POLICY "Admins view all claim applications, claimants view own"
ON claim_applications
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Users can insert own claim applications"
ON claim_applications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update all, claimants update own"
ON claim_applications
FOR UPDATE
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
)
WITH CHECK (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Admins delete all, claimants delete own"
ON claim_applications
FOR DELETE
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

-- Update profiles policies to allow admins to view all profiles
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;

CREATE POLICY "Admins view all profiles, users view own"
ON profiles
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Admins update all profiles, users update own"
ON profiles
FOR UPDATE
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
)
WITH CHECK (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Users can insert own profile"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Update documents policies for admin access
DROP POLICY IF EXISTS "documents_select_own" ON documents;
DROP POLICY IF EXISTS "documents_insert_own" ON documents;

CREATE POLICY "Admins view all documents, users view own"
ON documents
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Users can insert own documents"
ON documents
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Update messages policies for admin access
DROP POLICY IF EXISTS "messages_select_own" ON messages;
DROP POLICY IF EXISTS "messages_insert_own" ON messages;

CREATE POLICY "Admins view all messages, users view own"
ON messages
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = sender_id
);

CREATE POLICY "Users can insert own messages"
ON messages
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = sender_id);

-- Update banking details policies for admin access
DROP POLICY IF EXISTS "banking_select_own" ON banking_details;
DROP POLICY IF EXISTS "banking_insert_own" ON banking_details;
DROP POLICY IF EXISTS "banking_update_own" ON banking_details;

CREATE POLICY "Admins view all banking details, users view own"
ON banking_details
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Users can insert own banking details"
ON banking_details
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update all banking details, users update own"
ON banking_details
FOR UPDATE
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
)
WITH CHECK (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

-- Update notifications policies for admin access
DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
DROP POLICY IF EXISTS "notifications_update_own" ON notifications;

CREATE POLICY "Admins view all notifications, users view own"
ON notifications
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

CREATE POLICY "Admins update all notifications, users update own"
ON notifications
FOR UPDATE
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
)
WITH CHECK (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  auth.uid() = user_id
);

-- Update payments policies for admin access
DROP POLICY IF EXISTS "payments_select_own" ON payments;

CREATE POLICY "Admins view all payments, users view own"
ON payments
FOR SELECT
TO authenticated
USING (
  (SELECT profiles.role FROM profiles WHERE profiles.user_id = auth.uid()) = 'admin'
  OR
  EXISTS (
    SELECT 1 FROM claim_applications 
    WHERE claim_applications.id = payments.claim_id 
    AND claim_applications.user_id = auth.uid()
  )
);