/*
  # Add updated_at column to messages table

  1. Changes
    - Add updated_at column with default value
*/

-- Add updated_at column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'updated_at' AND table_schema = 'public'
  ) THEN
    ALTER TABLE messages ADD COLUMN updated_at timestamptz DEFAULT now() NOT NULL;
  END IF;
END $$;