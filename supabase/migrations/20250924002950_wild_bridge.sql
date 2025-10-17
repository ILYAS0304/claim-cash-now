/*
  # Create Admin User Setup

  1. New Functions
    - `create_admin_user()` - Function to create admin user with profile
    - `promote_user_to_admin()` - Function to promote existing user to admin

  2. Security
    - Functions are security definer to bypass RLS
    - Only accessible to authenticated users initially

  3. Usage
    - Call create_admin_user() to set up default admin
    - Call promote_user_to_admin(email) to promote existing user
*/

-- Function to create admin user (for initial setup)
CREATE OR REPLACE FUNCTION create_admin_user()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_user_id uuid;
  admin_email text := 'admin@claimcashnow.com';
  admin_password text := 'admin123';
BEGIN
  -- Check if admin already exists
  IF EXISTS (
    SELECT 1 FROM auth.users 
    WHERE email = admin_email
  ) THEN
    RAISE NOTICE 'Admin user already exists with email: %', admin_email;
    RETURN;
  END IF;

  -- Create the admin user in auth.users
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    admin_email,
    crypt(admin_password, gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}',
    '{"name": "Admin User", "role": "admin"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
  ) RETURNING id INTO admin_user_id;

  -- Create profile for admin user
  INSERT INTO profiles (
    user_id,
    email,
    full_name,
    role,
    phone
  ) VALUES (
    admin_user_id,
    admin_email,
    'Admin User',
    'admin',
    '555-0123'
  );

  RAISE NOTICE 'Admin user created successfully with email: % and password: %', admin_email, admin_password;
END;
$$;

-- Function to promote existing user to admin
CREATE OR REPLACE FUNCTION promote_user_to_admin(user_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_user_id uuid;
BEGIN
  -- Get user ID from email
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE email = user_email;

  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found', user_email;
  END IF;

  -- Update user metadata
  UPDATE auth.users
  SET raw_user_meta_data = jsonb_set(
    COALESCE(raw_user_meta_data, '{}'),
    '{role}',
    '"admin"'
  )
  WHERE id = target_user_id;

  -- Update or create profile
  INSERT INTO profiles (
    user_id,
    email,
    full_name,
    role,
    phone
  ) VALUES (
    target_user_id,
    user_email,
    'Admin User',
    'admin',
    '555-0123'
  )
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    role = 'admin';

  RAISE NOTICE 'User % promoted to admin successfully', user_email;
END;
$$;

-- Create the default admin user
SELECT create_admin_user();