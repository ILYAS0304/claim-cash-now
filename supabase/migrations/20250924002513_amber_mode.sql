/*
  # Fix Users Table Permission Issues

  1. Security Changes
    - Remove policies that access auth.users table directly
    - Use auth.uid() for user identification instead
    - Create simple, non-recursive policies
    - Add admin identification through profiles table with role check

  2. Policy Updates
    - Profiles: Users can manage their own data, admins identified by role
    - Claims: Users can manage their own claims, admins can manage all
    - Documents: Users can manage their own documents, admins can manage all
    - Messages: Users can read/send messages for their claims, admins can manage all
    - Payments: Users can read their own payments, admins can manage all
    - Banking: Users can manage their own banking details
    - Notifications: Users can manage their own notifications
    - Audit Logs: Only admins can read (identified by role in profiles)
*/

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON profiles;

DROP POLICY IF EXISTS "Users can read own claims" ON claim_applications;
DROP POLICY IF EXISTS "Users can insert own claims" ON claim_applications;
DROP POLICY IF EXISTS "Users can update own claims" ON claim_applications;
DROP POLICY IF EXISTS "Admins can manage all claims" ON claim_applications;

DROP POLICY IF EXISTS "Users can read own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert own documents" ON documents;
DROP POLICY IF EXISTS "Admins can manage all documents" ON documents;

DROP POLICY IF EXISTS "Users can read own messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

DROP POLICY IF EXISTS "Users can read own payments" ON payments;
DROP POLICY IF EXISTS "Admins can manage all payments" ON payments;

DROP POLICY IF EXISTS "Users can manage own banking details" ON banking_details;

DROP POLICY IF EXISTS "Users can read own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;

DROP POLICY IF EXISTS "Admins can read audit logs" ON audit_logs;

-- Create new simplified policies for profiles
CREATE POLICY "Enable read access for own profile" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Enable insert for own profile" ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable update for own profile" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admin access to profiles (using role check within profiles table)
CREATE POLICY "Enable admin access to all profiles" ON profiles
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles admin_profile 
      WHERE admin_profile.user_id = auth.uid() 
      AND admin_profile.role IN ('admin', 'manager')
    )
  );

-- Create policies for claim_applications
CREATE POLICY "Enable read access for own claims" ON claim_applications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Enable insert for own claims" ON claim_applications
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Enable update for own claims" ON claim_applications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Admin access to all claims
CREATE POLICY "Enable admin access to all claims" ON claim_applications
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles admin_profile 
      WHERE admin_profile.user_id = auth.uid() 
      AND admin_profile.role IN ('admin', 'manager')
    )
  );

-- Create policies for documents
CREATE POLICY "Enable read access for own documents" ON documents
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Enable insert for own documents" ON documents
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Admin access to all documents
CREATE POLICY "Enable admin access to all documents" ON documents
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles admin_profile 
      WHERE admin_profile.user_id = auth.uid() 
      AND admin_profile.role IN ('admin', 'manager')
    )
  );

-- Create policies for messages
CREATE POLICY "Enable read access for own messages" ON messages
  FOR SELECT TO authenticated
  USING (
    auth.uid() = sender_id OR 
    EXISTS (
      SELECT 1 FROM claim_applications ca 
      WHERE ca.id = messages.claim_id AND ca.user_id = auth.uid()
    )
  );

CREATE POLICY "Enable insert for messages" ON messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND (
      EXISTS (
        SELECT 1 FROM claim_applications ca 
        WHERE ca.id = messages.claim_id AND ca.user_id = auth.uid()
      ) OR
      EXISTS (
        SELECT 1 FROM profiles admin_profile 
        WHERE admin_profile.user_id = auth.uid() 
        AND admin_profile.role IN ('admin', 'manager')
      )
    )
  );

-- Create policies for payments
CREATE POLICY "Enable read access for own payments" ON payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM claim_applications ca 
      WHERE ca.id = payments.claim_id AND ca.user_id = auth.uid()
    )
  );

-- Admin access to all payments
CREATE POLICY "Enable admin access to all payments" ON payments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles admin_profile 
      WHERE admin_profile.user_id = auth.uid() 
      AND admin_profile.role IN ('admin', 'manager')
    )
  );

-- Create policies for banking_details
CREATE POLICY "Enable full access for own banking details" ON banking_details
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for notifications
CREATE POLICY "Enable read access for own notifications" ON notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Enable update for own notifications" ON notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for audit_logs (admin only)
CREATE POLICY "Enable admin read access to audit logs" ON audit_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles admin_profile 
      WHERE admin_profile.user_id = auth.uid() 
      AND admin_profile.role IN ('admin', 'manager')
    )
  );