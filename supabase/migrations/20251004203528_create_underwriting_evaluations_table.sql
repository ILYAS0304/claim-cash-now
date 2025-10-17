/*
  # Create Underwriting Evaluations Table

  1. New Tables
    - `underwriting_evaluations`
      - `id` (uuid, primary key)
      - `application_id` (uuid, foreign key to claim_applications)
      - `summary` (text) - Underwriter summary text
      - `projected_settlement` (numeric) - Projected gross settlement value
      - `expected_settlement_date` (date) - Expected settlement date
      - `coverage_rating` (integer) - Star rating 1-5
      - `coverage_notes` (text) - Coverage notes
      - `liability_rating` (integer) - Star rating 1-5
      - `liability_notes` (text) - Liability notes
      - `damages_rating` (integer) - Star rating 1-5
      - `damages_notes` (text) - Damages notes
      - `causation_rating` (integer) - Star rating 1-5
      - `causation_notes` (text) - Causation notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `underwriting_evaluations` table
    - Add policies for authenticated users to read their own evaluations
    - Add policies for admins to manage all evaluations
*/

CREATE TABLE IF NOT EXISTS underwriting_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  summary text,
  projected_settlement numeric(12, 2),
  expected_settlement_date date,
  coverage_rating integer CHECK (coverage_rating >= 1 AND coverage_rating <= 5),
  coverage_notes text,
  liability_rating integer CHECK (liability_rating >= 1 AND liability_rating <= 5),
  liability_notes text,
  damages_rating integer CHECK (damages_rating >= 1 AND damages_rating <= 5),
  damages_notes text,
  causation_rating integer CHECK (causation_rating >= 1 AND causation_rating <= 5),
  causation_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(application_id)
);

ALTER TABLE underwriting_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view underwriting for their applications"
  ON underwriting_evaluations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM claim_applications
      WHERE claim_applications.id = underwriting_evaluations.application_id
      AND claim_applications.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all underwriting evaluations"
  ON underwriting_evaluations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins can insert underwriting evaluations"
  ON underwriting_evaluations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins can update underwriting evaluations"
  ON underwriting_evaluations
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins can delete underwriting evaluations"
  ON underwriting_evaluations
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_underwriting_evaluations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_underwriting_evaluations_updated_at
  BEFORE UPDATE ON underwriting_evaluations
  FOR EACH ROW
  EXECUTE FUNCTION update_underwriting_evaluations_updated_at();
