/*
  # ClaimCashNow Complete Database Schema
  
  Creates all necessary tables for the complete claim management system.
*/

-- Drop existing tables to recreate
DROP TABLE IF EXISTS claim_applications CASCADE;
DROP TABLE IF EXISTS application_progress CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS banking_details CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS law_firms CASCADE;
DROP TABLE IF EXISTS case_shares CASCADE;
DROP TABLE IF EXISTS contract_templates CASCADE;
DROP TABLE IF EXISTS contracts CASCADE;
DROP TABLE IF EXISTS reminders CASCADE;
DROP TABLE IF EXISTS analytics_cache CASCADE;

-- Enhanced claim_applications table
CREATE TABLE claim_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'under_review', 'approved', 'funded', 'rejected', 'closed')),
  
  full_name text NOT NULL,
  date_of_birth date,
  phone text NOT NULL,
  email text NOT NULL,
  address text,
  city text,
  state text,
  zip_code text,
  
  accident_date date,
  accident_type text CHECK (accident_type IN ('auto_accident', 'slip_and_fall', 'medical_malpractice', 'workplace_injury', 'other')),
  accident_location text,
  accident_details text,
  injury_description text,
  medical_treatment text,
  estimated_settlement numeric(12, 2),
  
  attorney_name text,
  attorney_firm text,
  attorney_email text,
  attorney_phone text,
  
  requested_amount numeric(12, 2),
  funding_purpose text,
  
  approved_amount numeric(12, 2),
  funded_amount numeric(12, 2),
  funding_date timestamptz,
  
  admin_notes text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  
  completed_steps integer DEFAULT 0,
  total_steps integer DEFAULT 6,
  
  case_number text,
  settlement_amount numeric(12, 2),
  settlement_date date,
  repayment_amount numeric(12, 2),
  repayment_date date,
  
  submitted_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Application progress (autosave)
CREATE TABLE application_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  current_step integer DEFAULT 1,
  step_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Documents table
CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  document_type text NOT NULL CHECK (document_type IN ('police_report', 'medical_record', 'legal_document', 'id_proof', 'contract', 'other')),
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size bigint,
  mime_type text,
  
  uploaded_by uuid REFERENCES auth.users(id),
  notes text,
  
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Messages table
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  recipient_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  
  subject text,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  attachment_url text,
  
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Notifications table
CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  
  type text NOT NULL CHECK (type IN ('status_change', 'message', 'document_uploaded', 'payment', 'reminder', 'system')),
  title text NOT NULL,
  message text NOT NULL,
  
  is_read boolean DEFAULT false,
  email_sent boolean DEFAULT false,
  
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Banking details table
CREATE TABLE banking_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  
  account_holder_name text NOT NULL,
  bank_name text NOT NULL,
  account_number text NOT NULL,
  routing_number text NOT NULL,
  account_type text CHECK (account_type IN ('checking', 'savings')),
  
  is_verified boolean DEFAULT false,
  verified_at timestamptz,
  
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Payments table
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  
  amount numeric(12, 2) NOT NULL,
  payment_type text NOT NULL CHECK (payment_type IN ('funding', 'repayment', 'refund')),
  payment_method text CHECK (payment_method IN ('stripe', 'bank_transfer', 'check', 'other')),
  
  stripe_payment_id text,
  stripe_status text,
  
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
  
  transaction_date timestamptz DEFAULT now(),
  completed_at timestamptz,
  
  notes text,
  processed_by uuid REFERENCES auth.users(id),
  
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Audit logs table
CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  
  old_values jsonb,
  new_values jsonb,
  
  ip_address inet,
  user_agent text,
  
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Law firms table
CREATE TABLE law_firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  firm_name text NOT NULL,
  contact_person text,
  email text UNIQUE,
  phone text,
  address text,
  city text,
  state text,
  zip_code text,
  
  portal_access boolean DEFAULT false,
  portal_user_id uuid REFERENCES auth.users(id),
  
  total_cases integer DEFAULT 0,
  active_cases integer DEFAULT 0,
  average_multiple numeric(5, 2),
  
  notes text,
  
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Case shares table
CREATE TABLE case_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  law_firm_id uuid REFERENCES law_firms(id) ON DELETE CASCADE NOT NULL,
  
  can_view boolean DEFAULT true,
  can_update boolean DEFAULT false,
  can_view_documents boolean DEFAULT true,
  
  shared_by uuid REFERENCES auth.users(id),
  shared_at timestamptz DEFAULT now(),
  
  last_accessed timestamptz,
  
  UNIQUE(application_id, law_firm_id)
);

-- Contract templates table
CREATE TABLE contract_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  template_name text NOT NULL,
  template_type text NOT NULL CHECK (template_type IN ('funding_agreement', 'lien_confirmation', 'payoff_letter', 'case_update', 'other')),
  
  template_content text NOT NULL,
  variables jsonb DEFAULT '{}'::jsonb,
  
  is_active boolean DEFAULT true,
  
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Contracts table
CREATE TABLE contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE NOT NULL,
  template_id uuid REFERENCES contract_templates(id),
  
  contract_type text NOT NULL,
  contract_content text NOT NULL,
  
  principal_amount numeric(12, 2),
  fee_percentage numeric(5, 2),
  fee_amount numeric(12, 2),
  interest_rate numeric(5, 2),
  total_repayment_amount numeric(12, 2),
  
  agreement_date date,
  interest_start_date date,
  
  is_signed boolean DEFAULT false,
  signed_at timestamptz,
  signed_document_url text,
  
  generated_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Reminders table
CREATE TABLE reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid REFERENCES claim_applications(id) ON DELETE CASCADE,
  assigned_to uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  
  reminder_type text NOT NULL CHECK (reminder_type IN ('follow_up', 'document_request', 'payment_due', 'case_update', 'custom')),
  title text NOT NULL,
  description text,
  
  due_date timestamptz NOT NULL,
  is_recurring boolean DEFAULT false,
  recurrence_interval interval,
  
  is_completed boolean DEFAULT false,
  completed_at timestamptz,
  
  notification_sent boolean DEFAULT false,
  
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Analytics cache table
CREATE TABLE analytics_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  metric_name text NOT NULL UNIQUE,
  metric_data jsonb NOT NULL,
  
  calculated_at timestamptz DEFAULT now() NOT NULL,
  expires_at timestamptz
);

-- Create indexes
CREATE INDEX idx_applications_user_id ON claim_applications(user_id);
CREATE INDEX idx_applications_status ON claim_applications(status);
CREATE INDEX idx_applications_submitted_at ON claim_applications(submitted_at);
CREATE INDEX idx_documents_application_id ON documents(application_id);
CREATE INDEX idx_messages_application_id ON messages(application_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_payments_application_id ON payments(application_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_reminders_assigned_to ON reminders(assigned_to);
CREATE INDEX idx_reminders_due_date ON reminders(due_date);

-- Enable RLS
ALTER TABLE claim_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE banking_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE law_firms ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_cache ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own applications" ON claim_applications FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users can insert own applications" ON claim_applications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users and admins can update applications" ON claim_applications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins can delete applications" ON claim_applications FOR DELETE TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users can manage own progress" ON application_progress FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users and admins can view documents" ON documents FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin' OR 
         EXISTS (SELECT 1 FROM claim_applications WHERE id = documents.application_id AND user_id = auth.uid()));

CREATE POLICY "Users and admins can insert documents" ON documents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins can delete documents" ON documents FOR DELETE TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users can view own messages" ON messages FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = recipient_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users can send messages" ON messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update own messages" ON messages FOR UPDATE TO authenticated
  USING (auth.uid() = recipient_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK (auth.uid() = recipient_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users can manage own notifications" ON notifications FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id OR true);

CREATE POLICY "Users can manage own banking details" ON banking_details FOR ALL TO authenticated
  USING (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users and admins can view payments" ON payments FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins can manage payments" ON payments FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins can view audit logs" ON audit_logs FOR SELECT TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "System can insert audit logs" ON audit_logs FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can manage law firms" ON law_firms FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "View case shares" ON case_shares FOR SELECT TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin' OR 
         EXISTS (SELECT 1 FROM law_firms WHERE portal_user_id = auth.uid() AND id = case_shares.law_firm_id));

CREATE POLICY "Admins manage case shares" ON case_shares FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins manage templates" ON contract_templates FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Users and admins can view contracts" ON contracts FOR SELECT TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin' OR 
         EXISTS (SELECT 1 FROM claim_applications WHERE id = contracts.application_id AND user_id = auth.uid()));

CREATE POLICY "Admins manage contracts" ON contracts FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "View assigned reminders" ON reminders FOR SELECT TO authenticated
  USING (auth.uid() = assigned_to OR (SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins manage reminders" ON reminders FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "Admins view analytics" ON analytics_cache FOR SELECT TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

CREATE POLICY "System updates analytics" ON analytics_cache FOR ALL TO authenticated
  USING ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE user_id = auth.uid()) = 'admin');

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_claim_applications_updated_at BEFORE UPDATE ON claim_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_application_progress_updated_at BEFORE UPDATE ON application_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_banking_details_updated_at BEFORE UPDATE ON banking_details
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_law_firms_updated_at BEFORE UPDATE ON law_firms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contract_templates_updated_at BEFORE UPDATE ON contract_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contracts_updated_at BEFORE UPDATE ON contracts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
