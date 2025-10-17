/*
  # Enhanced ClaimCashNow Database Schema

  1. New Tables
    - `team_members` - Team management with roles and permissions
    - `contracts` - Contract generation and management
    - `case_analytics` - Analytics data for reporting
    - `funding_cases` - Portfolio/funded cases tracking
    - `liens` - Lien information for contracts

  2. Enhanced Tables
    - Enhanced `claim_applications` with case numbers and additional fields
    - Enhanced `profiles` with team member capabilities
    - Enhanced `documents` with contract document support

  3. Security
    - Enable RLS on all new tables
    - Add appropriate policies for admin/manager access
*/

-- Team Members Table
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'manager')),
  invited_by uuid REFERENCES auth.users(id),
  invited_at timestamptz DEFAULT now(),
  accepted_at timestamptz,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
  permissions jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Contracts Table
CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  contract_number text UNIQUE NOT NULL,
  contract_type text NOT NULL CHECK (contract_type IN ('funding_agreement', 'assignment', 'lien_agreement')),
  contract_content text NOT NULL,
  contract_data jsonb DEFAULT '{}',
  generated_by uuid REFERENCES auth.users(id),
  signed_by_client boolean DEFAULT false,
  client_signature_date timestamptz,
  admin_signature_date timestamptz,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'signed', 'executed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Liens Table
CREATE TABLE IF NOT EXISTS liens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  lien_type text NOT NULL CHECK (lien_type IN ('medical', 'attorney', 'other')),
  creditor_name text NOT NULL,
  creditor_contact text,
  lien_amount numeric(12,2) NOT NULL,
  description text,
  priority_order integer DEFAULT 1,
  status text DEFAULT 'active' CHECK (status IN ('active', 'satisfied', 'disputed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Case Analytics Table
CREATE TABLE IF NOT EXISTS case_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  metric_name text NOT NULL,
  metric_value numeric,
  metric_data jsonb DEFAULT '{}',
  recorded_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Funding Cases Table (Portfolio)
CREATE TABLE IF NOT EXISTS funding_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  case_number text UNIQUE NOT NULL,
  client_name text NOT NULL,
  funded_amount numeric(12,2) NOT NULL,
  funding_fee_percentage numeric(5,2) NOT NULL,
  expected_return numeric(12,2) NOT NULL,
  funding_date timestamptz NOT NULL,
  expected_settlement_date timestamptz,
  actual_settlement_date timestamptz,
  settlement_amount numeric(12,2),
  repayment_amount numeric(12,2),
  roi_percentage numeric(5,2),
  status text DEFAULT 'active' CHECK (status IN ('active', 'settled', 'defaulted', 'closed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add case_number to claim_applications if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'claim_applications' AND column_name = 'case_number'
  ) THEN
    ALTER TABLE claim_applications ADD COLUMN case_number text UNIQUE;
  END IF;
END $$;

-- Add funding fields to claim_applications if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'claim_applications' AND column_name = 'funding_fee_percentage'
  ) THEN
    ALTER TABLE claim_applications ADD COLUMN funding_fee_percentage numeric(5,2);
    ALTER TABLE claim_applications ADD COLUMN total_repayment_amount numeric(12,2);
    ALTER TABLE claim_applications ADD COLUMN settlement_date timestamptz;
    ALTER TABLE claim_applications ADD COLUMN final_settlement_amount numeric(12,2);
  END IF;
END $$;

-- Add team member fields to profiles if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'is_team_member'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_team_member boolean DEFAULT false;
    ALTER TABLE profiles ADD COLUMN team_permissions jsonb DEFAULT '{}';
  END IF;
END $$;

-- Enable RLS
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE liens ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE funding_cases ENABLE ROW LEVEL SECURITY;

-- RLS Policies for team_members
CREATE POLICY "Team members can view all team members"
  ON team_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admins can manage team members"
  ON team_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- RLS Policies for contracts
CREATE POLICY "Admin and managers can view contracts"
  ON contracts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admin and managers can manage contracts"
  ON contracts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

-- RLS Policies for liens
CREATE POLICY "Admin and managers can view liens"
  ON liens
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admin and managers can manage liens"
  ON liens
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

-- RLS Policies for case_analytics
CREATE POLICY "Admin and managers can view analytics"
  ON case_analytics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admin and managers can manage analytics"
  ON case_analytics
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

-- RLS Policies for funding_cases
CREATE POLICY "Admin and managers can view funding cases"
  ON funding_cases
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

CREATE POLICY "Admin and managers can manage funding cases"
  ON funding_cases
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role IN ('admin', 'manager')
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_team_members_role ON team_members(role);
CREATE INDEX IF NOT EXISTS idx_team_members_status ON team_members(status);
CREATE INDEX IF NOT EXISTS idx_contracts_claim_id ON contracts(claim_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_liens_claim_id ON liens(claim_id);
CREATE INDEX IF NOT EXISTS idx_case_analytics_claim_id ON case_analytics(claim_id);
CREATE INDEX IF NOT EXISTS idx_funding_cases_status ON funding_cases(status);
CREATE INDEX IF NOT EXISTS idx_funding_cases_funding_date ON funding_cases(funding_date);

-- Update triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_team_members_updated_at
    BEFORE UPDATE ON team_members
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contracts_updated_at
    BEFORE UPDATE ON contracts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_liens_updated_at
    BEFORE UPDATE ON liens
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_funding_cases_updated_at
    BEFORE UPDATE ON funding_cases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();