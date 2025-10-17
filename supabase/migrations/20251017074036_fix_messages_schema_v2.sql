/*
  # Fix messages table schema - drop old policies first

  1. Changes
    - Drop old RLS policies
    - Drop trigger and function
    - Add sender_type column
    - Clean up old columns
    - Create new RLS policies

  2. Notes
    - Updates messages table to match new schema
*/

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS update_messages_updated_at_trigger ON messages;
DROP FUNCTION IF EXISTS update_messages_updated_at();

-- Drop old RLS policies
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can read their application messages" ON messages;
DROP POLICY IF EXISTS "Users can create messages for their applications" ON messages;
DROP POLICY IF EXISTS "Admins can read all messages" ON messages;
DROP POLICY IF EXISTS "Admins can create messages" ON messages;
DROP POLICY IF EXISTS "Users can update message read status" ON messages;
DROP POLICY IF EXISTS "Authenticated users can read messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users can create messages" ON messages;
DROP POLICY IF EXISTS "Authenticated users can update messages" ON messages;

-- Add sender_type column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'sender_type' AND table_schema = 'public'
  ) THEN
    ALTER TABLE messages ADD COLUMN sender_type text;
  END IF;
END $$;

-- Set default value for existing rows
UPDATE messages SET sender_type = 'user' WHERE sender_type IS NULL;

-- Make column NOT NULL and add constraint
DO $$
BEGIN
  ALTER TABLE messages ALTER COLUMN sender_type SET NOT NULL;
  ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_sender_type_check;
  ALTER TABLE messages ADD CONSTRAINT messages_sender_type_check CHECK (sender_type IN ('admin', 'user'));
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- Remove unused columns from old schema
DO $$
BEGIN
  ALTER TABLE messages DROP COLUMN IF EXISTS topic CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS recipient_id CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS extension CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS subject CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS payload CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS event CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS private CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS attachment_url CASCADE;
  ALTER TABLE messages DROP COLUMN IF EXISTS inserted_at CASCADE;
EXCEPTION
  WHEN OTHERS THEN NULL;
END $$;

-- Recreate RLS policies
CREATE POLICY "Authenticated users can read messages"
  ON messages
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create messages"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update messages"
  ON messages
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Recreate trigger function for updated_at
CREATE OR REPLACE FUNCTION update_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate trigger
CREATE TRIGGER update_messages_updated_at_trigger
  BEFORE UPDATE ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_messages_updated_at();