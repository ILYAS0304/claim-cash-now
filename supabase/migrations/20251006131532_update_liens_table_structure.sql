/*
  # Update Liens Table Structure

  1. Changes
    - Add missing columns for lien management
    - Add agreement_date, interest_starts, total_principal, current_balance, interest_rate, lien_id
    - Update to match screenshot requirements

  2. Notes
    - Existing columns: claim_id, lien_type, creditor_name, creditor_contact, lien_amount, description, priority_order, status
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'lien_id'
  ) THEN
    ALTER TABLE liens ADD COLUMN lien_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'agreement_date'
  ) THEN
    ALTER TABLE liens ADD COLUMN agreement_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'interest_starts'
  ) THEN
    ALTER TABLE liens ADD COLUMN interest_starts date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'total_principal'
  ) THEN
    ALTER TABLE liens ADD COLUMN total_principal numeric(12, 2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'current_balance'
  ) THEN
    ALTER TABLE liens ADD COLUMN current_balance numeric(12, 2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'liens' AND column_name = 'interest_rate'
  ) THEN
    ALTER TABLE liens ADD COLUMN interest_rate numeric(5, 2) DEFAULT 0;
  END IF;
END $$;
