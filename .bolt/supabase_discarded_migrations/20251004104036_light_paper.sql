/*
  # Complete ClaimCashNow Platform Schema

  1. Enhanced Tables
    - `team_members` - Team management with roles
    - `contracts` - Generated contracts for approved claims
    - `liens` - Lien information for claims
    - `reports` - System reports and analytics
    - `analytics_data` - Analytics tracking
    - Enhanced existing tables with new fields

  2. Security
    - Enable RLS on all tables
    - Add comprehensive policies for different user roles
    - Team member access controls

  3. New Features
    - Contract generation
    - Team management
    - Advanced reporting
    - Analytics tracking
*/

-- Create team_members table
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

-- Create contracts table
CREATE TABLE IF NOT EXISTS contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  contract_number text UNIQUE NOT NULL,
  contract_type text DEFAULT 'funding_agreement' CHECK (contract_type IN ('funding_agreement', 'assignment', 'lien_agreement')),
  contract_content text NOT NULL,
  contract_data jsonb DEFAULT '{}',
  generated_by uuid REFERENCES auth.users(id),
  signed_by_client boolean DEFAULT false,
  client_signature_date timestamptz,
  client_ip_address text,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'signed', 'executed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create liens table
CREATE TABLE IF NOT EXISTS liens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  lien_type text NOT NULL CHECK (lien_type IN ('medical', 'attorney', 'insurance', 'other')),
  lien_holder_name text NOT NULL,
  lien_holder_contact text,
  lien_amount numeric(12,2) NOT NULL,
  lien_description text,
  priority_order integer DEFAULT 1,
  status text DEFAULT 'active' CHECK (status IN ('active', 'satisfied', 'disputed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create reports table
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_name text NOT NULL,
  report_type text NOT NULL CHECK (report_type IN ('financial', 'operational', 'compliance', 'custom')),
  report_data jsonb NOT NULL DEFAULT '{}',
  parameters jsonb DEFAULT '{}',
  generated_by uuid REFERENCES auth.users(id),
  date_range_start date,
  date_range_end date,
  status text DEFAULT 'completed' CHECK (status IN ('generating', 'completed', 'failed')),
  file_url text,
  created_at timestamptz DEFAULT now()
);

-- Create analytics_data table
CREATE TABLE IF NOT EXISTS analytics_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name text NOT NULL,
  metric_value numeric,
  metric_data jsonb DEFAULT '{}',
  date_recorded date DEFAULT CURRENT_DATE,
  category text,
  subcategory text,
  created_at timestamptz DEFAULT now()
);

-- Add new columns to existing tables
DO $$
BEGIN
  -- Add new columns to claim_applications if they don't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'claim_applications' AND column_name = 'case_number') THEN
    ALTER TABLE claim_applications ADD COLUMN case_number text UNIQUE;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'claim_applications' AND column_name = 'funding_fee_percentage') THEN
    ALTER TABLE claim_applications ADD COLUMN funding_fee_percentage numeric(5,2) DEFAULT 15.00;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'claim_applications' AND column_name = 'total_repayment_amount') THEN
    ALTER TABLE claim_applications ADD COLUMN total_repayment_amount numeric(12,2);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'claim_applications' AND column_name = 'settlement_date') THEN
    ALTER TABLE claim_applications ADD COLUMN settlement_date date;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'claim_applications' AND column_name = 'final_settlement_amount') THEN
    ALTER TABLE claim_applications ADD COLUMN final_settlement_amount numeric(12,2);
  END IF;

  -- Add new columns to profiles if they don't exist
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_team_member') THEN
    ALTER TABLE profiles ADD COLUMN is_team_member boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'team_permissions') THEN
    ALTER TABLE profiles ADD COLUMN team_permissions jsonb DEFAULT '{}';
  END IF;
END $$;

-- Enable RLS on new tables
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE liens ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_data ENABLE ROW LEVEL SECURITY;

-- Create policies for team_members
CREATE POLICY "Team members can view all team members"
  ON team_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role = 'admin' OR profiles.is_team_member = true)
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

-- Create policies for contracts
CREATE POLICY "Users can view their own contracts"
  ON contracts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM claim_applications 
      WHERE claim_applications.id = contracts.claim_id 
      AND claim_applications.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can view all contracts"
  ON contracts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

CREATE POLICY "Team members can manage contracts"
  ON contracts
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

-- Create policies for liens
CREATE POLICY "Users can view liens for their claims"
  ON liens
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM claim_applications 
      WHERE claim_applications.id = liens.claim_id 
      AND claim_applications.user_id = auth.uid()
    )
  );

CREATE POLICY "Team members can manage liens"
  ON liens
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

-- Create policies for reports
CREATE POLICY "Team members can view reports"
  ON reports
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

CREATE POLICY "Team members can create reports"
  ON reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

-- Create policies for analytics_data
CREATE POLICY "Team members can view analytics"
  ON analytics_data
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.user_id = auth.uid() 
      AND (profiles.role IN ('admin', 'manager') OR profiles.is_team_member = true)
    )
  );

CREATE POLICY "System can insert analytics data"
  ON analytics_data
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_team_members_role ON team_members(role);
CREATE INDEX IF NOT EXISTS idx_team_members_status ON team_members(status);
CREATE INDEX IF NOT EXISTS idx_contracts_claim_id ON contracts(claim_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_liens_claim_id ON liens(claim_id);
CREATE INDEX IF NOT EXISTS idx_liens_type ON liens(lien_type);
CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_analytics_metric ON analytics_data(metric_name);
CREATE INDEX IF NOT EXISTS idx_analytics_date ON analytics_data(date_recorded);

-- Create function to generate case numbers
CREATE OR REPLACE FUNCTION generate_case_number()
RETURNS text AS $$
DECLARE
  year_suffix text;
  sequence_num integer;
  case_num text;
BEGIN
  year_suffix := EXTRACT(YEAR FROM CURRENT_DATE)::text;
  
  SELECT COALESCE(MAX(CAST(SUBSTRING(case_number FROM 4) AS integer)), 0) + 1
  INTO sequence_num
  FROM claim_applications
  WHERE case_number LIKE 'CCN' || year_suffix || '%';
  
  case_num := 'CCN' || year_suffix || LPAD(sequence_num::text, 4, '0');
  
  RETURN case_num;
END;
$$ LANGUAGE plpgsql;

-- Create function to generate contract numbers
CREATE OR REPLACE FUNCTION generate_contract_number()
RETURNS text AS $$
DECLARE
  year_suffix text;
  sequence_num integer;
  contract_num text;
BEGIN
  year_suffix := EXTRACT(YEAR FROM CURRENT_DATE)::text;
  
  SELECT COALESCE(MAX(CAST(SUBSTRING(contract_number FROM 4) AS integer)), 0) + 1
  INTO sequence_num
  FROM contracts
  WHERE contract_number LIKE 'CNT' || year_suffix || '%';
  
  contract_num := 'CNT' || year_suffix || LPAD(sequence_num::text, 4, '0');
  
  RETURN contract_num;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate case numbers
CREATE OR REPLACE FUNCTION set_case_number()
RETURNS trigger AS $$
BEGIN
  IF NEW.case_number IS NULL THEN
    NEW.case_number := generate_case_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_case_number
  BEFORE INSERT ON claim_applications
  FOR EACH ROW
  EXECUTE FUNCTION set_case_number();

-- Create trigger to auto-generate contract numbers
CREATE OR REPLACE FUNCTION set_contract_number()
RETURNS trigger AS $$
BEGIN
  IF NEW.contract_number IS NULL THEN
    NEW.contract_number := generate_contract_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_contract_number
  BEFORE INSERT ON contracts
  FOR EACH ROW
  EXECUTE FUNCTION set_contract_number();

-- Insert sample analytics data
INSERT INTO analytics_data (metric_name, metric_value, category, subcategory) VALUES
('total_applications', 0, 'applications', 'count'),
('approved_applications', 0, 'applications', 'approved'),
('total_funded_amount', 0, 'financial', 'funding'),
('average_approval_time', 0, 'operations', 'efficiency'),
('client_satisfaction', 95, 'quality', 'satisfaction')
ON CONFLICT DO NOTHING;