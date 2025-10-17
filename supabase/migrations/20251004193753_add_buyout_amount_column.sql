/*
  # Add Buyout Amount Column

  1. Changes
    - Add buyout_amount column to claim_applications table
    - Allow null values (default)
    - Use numeric type for decimal precision

  2. Purpose
    - Track buyout amounts for plaintiff funding applications
    - Enable inline editing and tracking of buyout changes
*/

-- Add buyout_amount column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'claim_applications' AND column_name = 'buyout_amount'
  ) THEN
    ALTER TABLE claim_applications ADD COLUMN buyout_amount NUMERIC(10, 2);
  END IF;
END $$;
