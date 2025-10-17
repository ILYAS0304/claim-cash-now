/*
  # Add Additional Underwriting Fields

  1. Changes
    - Add additional_liens text field for tracking additional liens or prior funding
    - Add overall_score integer field for overall case score (1-10)
    - Add statute_limitations text field for statute of limitations information
    - Add mva_insight text field for MVA underwriting insights
    - Add disclaimer text field for underwriter disclaimers

  2. Security
    - No changes to RLS policies needed
*/

-- Add new fields to underwriting_evaluations table
ALTER TABLE underwriting_evaluations 
ADD COLUMN IF NOT EXISTS additional_liens text,
ADD COLUMN IF NOT EXISTS overall_score integer DEFAULT 5,
ADD COLUMN IF NOT EXISTS statute_limitations text,
ADD COLUMN IF NOT EXISTS mva_insight text,
ADD COLUMN IF NOT EXISTS disclaimer text;
