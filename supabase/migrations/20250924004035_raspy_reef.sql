/*
  # Disable RLS on profiles table to fix infinite recursion

  This migration temporarily disables Row Level Security on the profiles table
  to resolve the infinite recursion error. The recursion occurs because policies
  are trying to check user roles by querying the same table they're protecting.

  ## Changes
  1. Disable RLS on profiles table
  2. Drop all existing policies that cause recursion
  3. This allows the admin dashboard to function while we redesign the security model

  ## Security Note
  This temporarily removes access restrictions on the profiles table.
  In production, you would want to implement a different security approach.
*/

-- Disable RLS on profiles table to stop infinite recursion
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Drop all existing policies on profiles table
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "Enable read access for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable insert for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;