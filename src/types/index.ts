// User & Authentication Types
export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: 'claimant' | 'admin' | 'manager';
  created_at: string;
  updated_at: string;
  date_of_birth?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  is_team_member?: boolean;
  team_permissions?: Record<string, any>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'claimant' | 'admin' | 'manager';
  created_at: string;
  updated_at: string;
  date_of_birth?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
}

// Application Types
export interface ClaimApplication {
  id: string;
  user_id: string;
  status: 'new' | 'underwriting' | 'approved' | 'rejected' | 'funded';

  // Personal Information
  full_name: string;
  date_of_birth?: string;
  phone: string;
  email: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;

  // Accident Information
  accident_date?: string;
  accident_type?: 'auto_accident' | 'slip_and_fall' | 'medical_malpractice' | 'workplace_injury' | 'other';
  accident_location?: string;
  accident_details?: string;
  injury_description?: string;
  medical_treatment?: string;
  estimated_settlement?: number;

  // Legal Representation
  attorney_name?: string;
  attorney_firm?: string;
  attorney_email?: string;
  attorney_phone?: string;

  // Funding Request
  requested_amount?: number;
  funding_purpose?: string;

  // Admin & Approval
  approved_amount?: number;
  buyout_amount?: number;
  funded_amount?: number;
  funding_date?: string;
  admin_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;

  // Progress
  completed_steps: number;
  total_steps: number;

  // Settlement
  case_number?: string;
  settlement_amount?: number;
  settlement_date?: string;
  repayment_amount?: number;
  repayment_date?: string;

  // Timestamps
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

// Application Progress (Autosave)
export interface ApplicationProgress {
  id: string;
  user_id: string;
  current_step: number;
  step_data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Document Types
export interface Document {
  id: string;
  application_id: string;
  user_id: string;
  document_type: 'police_report' | 'medical_record' | 'legal_document' | 'id_proof' | 'contract' | 'other';
  file_name: string;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  uploaded_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Message Types
export interface Message {
  id: string;
  application_id: string;
  sender_id?: string;
  sender_type: 'admin' | 'user';
  message: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

// Notification Types
export interface Notification {
  id: string;
  user_id: string;
  application_id?: string;
  type: 'status_change' | 'message' | 'document_uploaded' | 'payment' | 'reminder' | 'system';
  title: string;
  message: string;
  is_read: boolean;
  email_sent: boolean;
  created_at: string;
}

// Banking Types
export interface BankingDetails {
  id: string;
  user_id: string;
  account_holder_name: string;
  bank_name: string;
  account_number: string;
  routing_number: string;
  account_type: 'checking' | 'savings';
  is_verified: boolean;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

// Payment Types
export interface Payment {
  id: string;
  application_id: string;
  user_id: string;
  amount: number;
  payment_type: 'funding' | 'repayment' | 'refund';
  payment_method?: 'stripe' | 'bank_transfer' | 'check' | 'other';
  stripe_payment_id?: string;
  stripe_status?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
  transaction_date?: string;
  completed_at?: string;
  notes?: string;
  processed_by?: string;
  created_at: string;
}

// Audit Log Types
export interface AuditLog {
  id: string;
  user_id?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

// Law Firm Types
export interface LawFirm {
  id: string;
  firm_name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  portal_access: boolean;
  portal_user_id?: string;
  total_cases: number;
  active_cases: number;
  average_multiple?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Case Share Types
export interface CaseShare {
  id: string;
  application_id: string;
  law_firm_id: string;
  can_view: boolean;
  can_update: boolean;
  can_view_documents: boolean;
  shared_by?: string;
  shared_at: string;
  last_accessed?: string;
}

// Contract Template Types
export interface ContractTemplate {
  id: string;
  template_name: string;
  template_type: 'funding_agreement' | 'lien_confirmation' | 'payoff_letter' | 'case_update' | 'other';
  template_content: string;
  variables: Record<string, any>;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// Contract Types
export interface Contract {
  id: string;
  application_id: string;
  template_id?: string;
  contract_type: string;
  contract_content: string;
  principal_amount?: number;
  fee_percentage?: number;
  fee_amount?: number;
  interest_rate?: number;
  total_repayment_amount?: number;
  agreement_date?: string;
  interest_start_date?: string;
  is_signed: boolean;
  signed_at?: string;
  signed_document_url?: string;
  generated_by?: string;
  created_at: string;
  updated_at: string;
}

// Reminder Types
export interface Reminder {
  id: string;
  application_id?: string;
  assigned_to?: string;
  reminder_type: 'follow_up' | 'document_request' | 'payment_due' | 'case_update' | 'custom';
  title: string;
  description?: string;
  due_date: string;
  is_recurring: boolean;
  recurrence_interval?: string;
  is_completed: boolean;
  completed_at?: string;
  notification_sent: boolean;
  created_by?: string;
  created_at: string;
}

// Analytics Types
export interface AnalyticsCache {
  id: string;
  metric_name: string;
  metric_data: Record<string, any>;
  calculated_at: string;
  expires_at?: string;
}

// Dashboard Stats
export interface AdminStats {
  total_applications: number;
  pending_review: number;
  approved: number;
  funded: number;
  rejected: number;
  total_funded_amount: number;
  total_clients: number;
  active_cases: number;
  monthly_revenue: number;
}

// Multi-step Form Types
export interface ApplicationStep {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  current: boolean;
}

export interface FormStepData {
  step: number;
  data: Record<string, any>;
  isValid: boolean;
}

// Team Member Types
export interface TeamMember {
  id: string;
  user_id?: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager';
  invited_by?: string;
  invited_at: string;
  accepted_at?: string;
  status: 'pending' | 'active' | 'inactive';
  permissions: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Report Types
export interface ReportData {
  period: string;
  total_applications: number;
  approved_applications: number;
  rejected_applications: number;
  total_funded: number;
  average_funding_amount: number;
  roi_percentage?: number;
  settlement_rate?: number;
}

// Application Filter Types
export interface ApplicationFilters {
  status?: ClaimApplication['status'] | 'all';
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  searchQuery?: string;
}

// Notification Preferences
export interface NotificationPreferences {
  email_enabled: boolean;
  sms_enabled: boolean;
  status_changes: boolean;
  messages: boolean;
  payments: boolean;
  reminders: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Stripe Types
export interface StripePaymentIntent {
  id: string;
  amount: number;
  currency: string;
  status: string;
  client_secret?: string;
}

// Form Validation Types
export interface ValidationError {
  field: string;
  message: string;
}

export interface FormErrors {
  [key: string]: string;
}

// File Upload Types
export interface FileUploadProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
  url?: string;
}

// Chart Data Types
export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface TimeSeriesData {
  date: string;
  value: number;
  category?: string;
}

// Dashboard Widget Types
export interface DashboardWidget {
  id: string;
  title: string;
  type: 'stat' | 'chart' | 'table' | 'list';
  data: any;
  size: 'small' | 'medium' | 'large';
  order: number;
}
