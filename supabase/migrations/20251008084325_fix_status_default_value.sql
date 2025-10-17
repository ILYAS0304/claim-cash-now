/*
  # Fix Status Column Default Value

  1. Changes
    - Update the default value for status column from 'draft' to 'new'
    - This aligns with the check constraint that only allows: 'new', 'underwriting', 'approved', 'rejected', 'funded'

  2. Security
    - No changes to RLS policies needed
*/

-- Update the default value for status column to 'new'
ALTER TABLE claim_applications 
ALTER COLUMN status SET DEFAULT 'new';
