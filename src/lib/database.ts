import { supabase } from './supabase';
import type {
  ClaimApplication,
  ApplicationProgress,
  Document,
  Message,
  Payment,
  BankingDetails,
  Notification,
  Profile,
  LawFirm,
  CaseShare,
  ContractTemplate,
  Contract,
  Reminder,
  AnalyticsCache,
  AdminStats
} from '../types';

export const profileService = {
  async getProfile(userId: string): Promise<Profile | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createProfile(profile: Omit<Profile, 'id' | 'created_at' | 'updated_at'>): Promise<Profile> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('profiles')
      .insert(profile)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const claimService = {
  async getClaimsByUser(userId: string): Promise<ClaimApplication[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('claim_applications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getClaim(claimId: string): Promise<ClaimApplication | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('claim_applications')
      .select('*')
      .eq('id', claimId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createClaim(claim: Omit<ClaimApplication, 'id' | 'created_at' | 'updated_at'>): Promise<ClaimApplication> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('claim_applications')
      .insert(claim)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateClaim(claimId: string, updates: Partial<ClaimApplication>): Promise<ClaimApplication> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('claim_applications')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', claimId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getAllClaims(): Promise<ClaimApplication[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('claim_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getClaimStats(): Promise<AdminStats> {
    if (!supabase) throw new Error('Database not configured');

    const { data: claims, error } = await supabase
      .from('claim_applications')
      .select('status, approved_amount, funded_amount, user_id');

    if (error) throw error;

    const uniqueClients = new Set(claims?.map(c => c.user_id) || []);

    const stats: AdminStats = {
      total_applications: claims?.length || 0,
      pending_review: claims?.filter(c => c.status === 'submitted' || c.status === 'under_review').length || 0,
      approved: claims?.filter(c => c.status === 'approved').length || 0,
      funded: claims?.filter(c => c.status === 'funded').length || 0,
      rejected: claims?.filter(c => c.status === 'rejected').length || 0,
      total_funded_amount: claims?.reduce((sum, c) => sum + (c.funded_amount || 0), 0) || 0,
      total_clients: uniqueClients.size,
      active_cases: claims?.filter(c => ['submitted', 'under_review', 'approved', 'funded'].includes(c.status)).length || 0,
      monthly_revenue: 0
    };

    return stats;
  },

  async submitClaim(claimId: string): Promise<ClaimApplication> {
    return this.updateClaim(claimId, {
      status: 'submitted',
      submitted_at: new Date().toISOString()
    });
  },

  async approveClaim(claimId: string, approvedAmount: number, adminNotes?: string): Promise<ClaimApplication> {
    return this.updateClaim(claimId, {
      status: 'approved',
      approved_amount: approvedAmount,
      admin_notes: adminNotes,
      reviewed_at: new Date().toISOString()
    });
  },

  async rejectClaim(claimId: string, rejectionReason: string): Promise<ClaimApplication> {
    return this.updateClaim(claimId, {
      status: 'rejected',
      rejection_reason: rejectionReason,
      reviewed_at: new Date().toISOString()
    });
  },

  async fundClaim(claimId: string, fundedAmount: number): Promise<ClaimApplication> {
    return this.updateClaim(claimId, {
      status: 'funded',
      funded_amount: fundedAmount,
      funding_date: new Date().toISOString()
    });
  }
};

export const applicationProgressService = {
  async getProgress(userId: string): Promise<ApplicationProgress | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('application_progress')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async saveProgress(userId: string, currentStep: number, stepData: Record<string, any>): Promise<ApplicationProgress> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('application_progress')
      .upsert({
        user_id: userId,
        current_step: currentStep,
        step_data: stepData,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async clearProgress(userId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('application_progress')
      .delete()
      .eq('user_id', userId);

    if (error) throw error;
  }
};

export const documentService = {
  async getDocumentsByApplication(applicationId: string): Promise<Document[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async uploadDocument(document: Omit<Document, 'id' | 'created_at' | 'updated_at'>): Promise<Document> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('documents')
      .insert(document)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteDocument(documentId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (error) throw error;
  }
};

export const messageService = {
  async getMessagesByApplication(applicationId: string): Promise<Message[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async sendMessage(message: Omit<Message, 'id' | 'created_at'>): Promise<Message> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('messages')
      .insert(message)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async markMessageAsRead(messageId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('id', messageId);

    if (error) throw error;
  }
};

export const notificationService = {
  async getNotifications(userId: string): Promise<Notification[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;
    return data || [];
  },

  async createNotification(notification: Omit<Notification, 'id' | 'created_at'>): Promise<Notification> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async markAsRead(notificationId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) throw error;
  },

  async markAllAsRead(userId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;
  }
};

export const bankingService = {
  async getBankingDetails(userId: string): Promise<BankingDetails | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('banking_details')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async saveBankingDetails(bankingDetails: Omit<BankingDetails, 'id' | 'created_at' | 'updated_at'>): Promise<BankingDetails> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('banking_details')
      .upsert({
        ...bankingDetails,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async verifyBankingDetails(userId: string): Promise<BankingDetails> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('banking_details')
      .update({
        is_verified: true,
        verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const paymentService = {
  async getPaymentsByApplication(applicationId: string): Promise<Payment[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createPayment(payment: Omit<Payment, 'id' | 'created_at'>): Promise<Payment> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('payments')
      .insert(payment)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updatePaymentStatus(paymentId: string, status: Payment['status'], completedAt?: string): Promise<Payment> {
    if (!supabase) throw new Error('Database not configured');

    const updates: any = { status };
    if (completedAt) updates.completed_at = completedAt;

    const { data, error } = await supabase
      .from('payments')
      .update(updates)
      .eq('id', paymentId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const lawFirmService = {
  async getLawFirms(): Promise<LawFirm[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('law_firms')
      .select('*')
      .order('firm_name', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async getLawFirm(firmId: string): Promise<LawFirm | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('law_firms')
      .select('*')
      .eq('id', firmId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createLawFirm(firm: Omit<LawFirm, 'id' | 'created_at' | 'updated_at'>): Promise<LawFirm> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('law_firms')
      .insert(firm)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateLawFirm(firmId: string, updates: Partial<LawFirm>): Promise<LawFirm> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('law_firms')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', firmId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const caseShareService = {
  async shareCase(share: Omit<CaseShare, 'id' | 'shared_at'>): Promise<CaseShare> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('case_shares')
      .insert(share)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getSharedCases(lawFirmId: string): Promise<CaseShare[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('case_shares')
      .select('*')
      .eq('law_firm_id', lawFirmId);

    if (error) throw error;
    return data || [];
  },

  async updateCaseShare(shareId: string, updates: Partial<CaseShare>): Promise<CaseShare> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('case_shares')
      .update(updates)
      .eq('id', shareId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async revokeAccess(shareId: string): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('case_shares')
      .delete()
      .eq('id', shareId);

    if (error) throw error;
  }
};

export const contractTemplateService = {
  async getTemplates(): Promise<ContractTemplate[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contract_templates')
      .select('*')
      .eq('is_active', true)
      .order('template_name', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async getTemplate(templateId: string): Promise<ContractTemplate | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contract_templates')
      .select('*')
      .eq('id', templateId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async createTemplate(template: Omit<ContractTemplate, 'id' | 'created_at' | 'updated_at'>): Promise<ContractTemplate> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contract_templates')
      .insert(template)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const contractService = {
  async getContracts(): Promise<Contract[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contracts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getContractsByApplication(applicationId: string): Promise<Contract[]> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contracts')
      .select('*')
      .eq('application_id', applicationId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createContract(contract: Omit<Contract, 'id' | 'created_at' | 'updated_at'>): Promise<Contract> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contracts')
      .insert(contract)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async signContract(contractId: string, signedDocumentUrl: string): Promise<Contract> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('contracts')
      .update({
        is_signed: true,
        signed_at: new Date().toISOString(),
        signed_document_url: signedDocumentUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', contractId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const reminderService = {
  async getReminders(assignedTo?: string): Promise<Reminder[]> {
    if (!supabase) throw new Error('Database not configured');

    let query = supabase
      .from('reminders')
      .select('*')
      .eq('is_completed', false)
      .order('due_date', { ascending: true });

    if (assignedTo) {
      query = query.eq('assigned_to', assignedTo);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  },

  async createReminder(reminder: Omit<Reminder, 'id' | 'created_at'>): Promise<Reminder> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('reminders')
      .insert(reminder)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async completeReminder(reminderId: string): Promise<Reminder> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('reminders')
      .update({
        is_completed: true,
        completed_at: new Date().toISOString()
      })
      .eq('id', reminderId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

export const analyticsService = {
  async getCachedMetric(metricName: string): Promise<AnalyticsCache | null> {
    if (!supabase) throw new Error('Database not configured');

    const { data, error } = await supabase
      .from('analytics_cache')
      .select('*')
      .eq('metric_name', metricName)
      .maybeSingle();

    if (error) throw error;

    if (data && data.expires_at) {
      const expiresAt = new Date(data.expires_at);
      if (expiresAt < new Date()) {
        return null;
      }
    }

    return data;
  },

  async cacheMetric(metricName: string, metricData: Record<string, any>, expiresInMinutes: number = 60): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresInMinutes);

    const { error } = await supabase
      .from('analytics_cache')
      .upsert({
        metric_name: metricName,
        metric_data: metricData,
        calculated_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString()
      });

    if (error) throw error;
  }
};

export const auditService = {
  async logAction(
    userId: string | undefined,
    action: string,
    entityType: string,
    entityId?: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>
  ): Promise<void> {
    if (!supabase) throw new Error('Database not configured');

    const { error } = await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        old_values: oldValues,
        new_values: newValues
      });

    if (error) console.error('Audit log error:', error);
  }
};

export const teamService = {
  async getTeamMembers(): Promise<any[]> {
    return [];
  }
};

export const lienService = {
  async getLiens(): Promise<any[]> {
    return [];
  }
};

export const fundingCaseService = {
  async getFundingCases(): Promise<any[]> {
    return [];
  }
};
