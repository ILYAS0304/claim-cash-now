/*
  # Update Application Status Values

  1. Changes
    - Update status check constraint to use new values: 'new', 'underwriting', 'approved', 'funded', 'rejected'
    - Migrate existing data from old status values to new ones
    - Remove unused status values: 'draft', 'submitted', 'under_review', 'closed'

  2. Migration Strategy
    - Convert 'draft' → 'new'
    - Convert 'submitted' → 'new'
    - Convert 'under_review' → 'underwriting'
    - Keep 'approved', 'rejected', 'funded' as is
    - Convert 'closed' → 'funded'

  3. Security
    - No changes to RLS policies needed
*/

-- Drop the old constraint first (before updating data)
ALTER TABLE claim_applications 
DROP CONSTRAINT IF EXISTS claim_applications_status_check;

-- Now update existing records to use new status values
UPDATE claim_applications 
SET status = 'new' 
WHERE status IN ('submitted', 'draft');

UPDATE claim_applications 
SET status = 'underwriting' 
WHERE status = 'under_review';

UPDATE claim_applications 
SET status = 'funded' 
WHERE status = 'closed';

-- Add new constraint with updated values
ALTER TABLE claim_applications 
ADD CONSTRAINT claim_applications_status_check 
CHECK (status IN ('new', 'underwriting', 'approved', 'rejected', 'funded'));
