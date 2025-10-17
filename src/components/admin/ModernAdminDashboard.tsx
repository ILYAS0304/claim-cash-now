import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
  LayoutDashboard, FileText, Briefcase, BarChart3, LogOut, Search,
  DollarSign, TrendingUp, TrendingDown, Eye, MessageSquare, Upload,
  Plus, X, Menu, Filter, Send, Calendar, User, Building, Shield,
  RefreshCw, CheckCircle, XCircle, Clock, AlertCircle, ArrowRight,
  FolderOpen, XOctagon, FileBarChart, Settings, PlusCircle, Star, ChevronDown, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import type { ClaimApplication } from '../../types';
import { LienModal } from './LienModal';
import { ProfilePage } from './pages/ProfilePage';
import { DashboardPage } from './pages/DashboardPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { ReportsPage } from './pages/ReportsPage';

type MainTab = 'dashboard' | 'applications' | 'open_applications' | 'rejected_applications' | 'portfolio' | 'reports';
type DetailTab = 'details' | 'underwriting' | 'applications' | 'liens' | 'documents' | 'messages';

interface DashboardStats {
  totalApplications: number;
  openApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
  portfolioValue: number;
  avgFundingAmount: number;
  monthlyGrowth: number;
}

interface ModernAdminDashboardProps {
  initialView?: 'open' | 'rejected';
}

export const ModernAdminDashboard: React.FC<ModernAdminDashboardProps> = ({ initialView }) => {
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mainTab, setMainTab] = useState<MainTab>(
    initialView === 'open' ? 'open_applications' :
    initialView === 'rejected' ? 'rejected_applications' :
    'dashboard'
  );
  const [applicationsMenuOpen, setApplicationsMenuOpen] = useState(false);
  const [applications, setApplications] = useState<ClaimApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ClaimApplication | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalApplications: 0,
    openApplications: 0,
    approvedApplications: 0,
    rejectedApplications: 0,
    portfolioValue: 0,
    avgFundingAmount: 0,
    monthlyGrowth: 0
  });
  const [monthlyStats, setMonthlyStats] = useState({
    totalGrowth: 0,
    openGrowth: 0,
    portfolioGrowth: 0,
    avgFundingGrowth: 0
  });

  // Filters
  const [showFilters, setShowFilters] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [createdDateFrom, setCreatedDateFrom] = useState('');
  const [createdDateTo, setCreatedDateTo] = useState('');
  const [accidentDateFrom, setAccidentDateFrom] = useState('');
  const [accidentDateTo, setAccidentDateTo] = useState('');
  const [lawFirmFilter, setLawFirmFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Activity and Messages
  const [activityFeed, setActivityFeed] = useState<any[]>([]);
  const [newNote, setNewNote] = useState('');
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageToClaimant, setMessageToClaimant] = useState('');

  // Documents and Liens
  const [documents, setDocuments] = useState<any[]>([]);
  const [liens, setLiens] = useState<any[]>([]);
  const [underwritingData, setUnderwritingData] = useState<any>(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [showLienModal, setShowLienModal] = useState(false);
  const [editingLien, setEditingLien] = useState<any>(null);
  const [showUnderwritingModal, setShowUnderwritingModal] = useState(false);
  const [editingApprovedAmount, setEditingApprovedAmount] = useState(false);
  const [approvedAmountValue, setApprovedAmountValue] = useState('');
  const [showContractModal, setShowContractModal] = useState(false);
  const [generatingContract, setGeneratingContract] = useState(false);

  // Notification system
  const [notification, setNotification] = useState<{
    show: boolean;
    type: 'success' | 'error' | 'info';
    message: string;
  }>({ show: false, type: 'info', message: '' });

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ show: true, type, message });
    setTimeout(() => {
      setNotification({ show: false, type: 'info', message: '' });
    }, 5000);
  };

  const [underwritingForm, setUnderwritingForm] = useState({
    summary: '',
    projected_settlement: '',
    expected_settlement_date: '',
    coverage_rating: 5,
    coverage_notes: '',
    liability_rating: 5,
    liability_notes: '',
    damages_rating: 5,
    damages_notes: '',
    causation_rating: 5,
    causation_notes: '',
    additional_liens: '',
    overall_score: 5,
    statute_limitations: '',
    mva_insight: '',
    disclaimer: ''
  });

  useEffect(() => {
    fetchApplications();
    calculateStats();
  }, []);

  useEffect(() => {
    if (selectedApplication) {
      fetchActivityFeed(selectedApplication.id);
      fetchDocuments(selectedApplication.id);
      fetchLiens(selectedApplication.id);
      fetchUnderwritingData(selectedApplication.id);
    }
  }, [selectedApplication]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('claim_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (err: any) {
      console.error('Error fetching applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = async () => {
    try {
      const { data, error } = await supabase
        .from('claim_applications')
        .select('*');

      if (error) throw error;

      const now = new Date();
      const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const currentMonthData = data?.filter(a => new Date(a.created_at) >= currentMonth) || [];
      const lastMonthData = data?.filter(a => {
        const createdAt = new Date(a.created_at);
        return createdAt >= lastMonth && createdAt < currentMonth;
      }) || [];

      const total = data?.length || 0;
      const open = data?.filter(a => ['new', 'underwriting'].includes(a.status)).length || 0;
      const approved = data?.filter(a => a.status === 'approved').length || 0;
      const rejected = data?.filter(a => a.status === 'rejected').length || 0;
      const portfolio = data?.filter(a => ['approved', 'funded'].includes(a.status)) || [];

      const portfolioVal = portfolio.reduce((sum, app) => sum + (app.approved_amount || 0), 0);
      const avgAmount = portfolio.length > 0 ? portfolioVal / portfolio.length : 0;

      const currentOpen = currentMonthData.filter(a => ['new', 'underwriting'].includes(a.status)).length;
      const lastOpen = lastMonthData.filter(a => ['new', 'underwriting'].includes(a.status)).length;

      const currentPortfolio = currentMonthData.filter(a => ['approved', 'funded'].includes(a.status));
      const lastPortfolio = lastMonthData.filter(a => ['approved', 'funded'].includes(a.status));

      const currentPortfolioVal = currentPortfolio.reduce((sum, app) => sum + (app.approved_amount || 0), 0);
      const lastPortfolioVal = lastPortfolio.reduce((sum, app) => sum + (app.approved_amount || 0), 0);

      const currentAvg = currentPortfolio.length > 0 ? currentPortfolioVal / currentPortfolio.length : 0;
      const lastAvg = lastPortfolio.length > 0 ? lastPortfolioVal / lastPortfolio.length : 0;

      const calculateGrowth = (current: number, last: number) => {
        if (last === 0) return current > 0 ? 100 : 0;
        return ((current - last) / last) * 100;
      };

      setStats({
        totalApplications: total,
        openApplications: open,
        approvedApplications: approved,
        rejectedApplications: rejected,
        portfolioValue: portfolioVal,
        avgFundingAmount: avgAmount,
        monthlyGrowth: 12.5
      });

      setMonthlyStats({
        totalGrowth: calculateGrowth(currentMonthData.length, lastMonthData.length),
        openGrowth: calculateGrowth(currentOpen, lastOpen),
        portfolioGrowth: calculateGrowth(currentPortfolioVal, lastPortfolioVal),
        avgFundingGrowth: calculateGrowth(currentAvg, lastAvg)
      });
    } catch (err) {
      console.error('Error calculating stats:', err);
    }
  };

  const fetchActivityFeed = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivityFeed(data || []);
    } catch (err) {
      console.error('Error fetching activity:', err);
    }
  };

  const fetchDocuments = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  const fetchLiens = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('liens')
        .select('*')
        .eq('claim_id', applicationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLiens(data || []);
    } catch (err) {
      console.error('Error fetching liens:', err);
    }
  };

  const fetchUnderwritingData = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('underwriting_evaluations')
        .select('*')
        .eq('application_id', applicationId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      setUnderwritingData(data);
      if (data) {
        setUnderwritingForm({
          summary: data.summary || '',
          projected_settlement: data.projected_settlement || '',
          expected_settlement_date: data.expected_settlement_date || '',
          coverage_rating: data.coverage_rating || 5,
          coverage_notes: data.coverage_notes || '',
          liability_rating: data.liability_rating || 5,
          liability_notes: data.liability_notes || '',
          damages_rating: data.damages_rating || 5,
          damages_notes: data.damages_notes || '',
          causation_rating: data.causation_rating || 5,
          causation_notes: data.causation_notes || '',
          additional_liens: data.additional_liens || '',
          overall_score: data.overall_score || 5,
          statute_limitations: data.statute_limitations || '',
          mva_insight: data.mva_insight || '',
          disclaimer: data.disclaimer || ''
        });
      }
    } catch (err) {
      console.error('Error fetching underwriting data:', err);
    }
  };

  const handleSaveUnderwriting = async () => {
    if (!selectedApplication) return;

    try {
      const underwritingPayload = {
        application_id: selectedApplication.id,
        summary: underwritingForm.summary,
        projected_settlement: underwritingForm.projected_settlement ? parseFloat(underwritingForm.projected_settlement) : null,
        expected_settlement_date: underwritingForm.expected_settlement_date || null,
        coverage_rating: underwritingForm.coverage_rating,
        coverage_notes: underwritingForm.coverage_notes,
        liability_rating: underwritingForm.liability_rating,
        liability_notes: underwritingForm.liability_notes,
        damages_rating: underwritingForm.damages_rating,
        damages_notes: underwritingForm.damages_notes,
        causation_rating: underwritingForm.causation_rating,
        causation_notes: underwritingForm.causation_notes,
        additional_liens: underwritingForm.additional_liens,
        overall_score: underwritingForm.overall_score,
        statute_limitations: underwritingForm.statute_limitations,
        mva_insight: underwritingForm.mva_insight,
        disclaimer: underwritingForm.disclaimer
      };

      if (underwritingData?.id) {
        const { error } = await supabase
          .from('underwriting_evaluations')
          .update({ ...underwritingPayload, updated_at: new Date().toISOString() })
          .eq('id', underwritingData.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('underwriting_evaluations')
          .insert(underwritingPayload);

        if (error) throw error;
      }

      setShowUnderwritingModal(false);
      fetchUnderwritingData(selectedApplication.id);
      showNotification('success', 'Underwriting evaluation saved successfully!');
    } catch (err: any) {
      console.error('Error saving underwriting:', err);
      showNotification('error', `Failed to save underwriting: ${err.message}`);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedApplication) return;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
          ...(newStatus === 'approved' && { reviewed_by: user?.id, reviewed_at: new Date().toISOString() }),
          ...(newStatus === 'rejected' && { reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
        })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      // Add system message about status change
      await supabase.from('messages').insert([{
        application_id: selectedApplication.id,
        sender_id: user?.id,
        recipient_id: selectedApplication.user_id,
        topic: 'application',
        extension: 'system',
        subject: 'Status Update',
        message: `Application status changed to: ${newStatus.toUpperCase()}`,
        is_read: false,
        private: false
      }] as any);

      fetchApplications();
      setSelectedApplication({ ...selectedApplication, status: newStatus });
    } catch (err: any) {
      console.error('Error updating status:', err);
    }
  };

  const handleUpdateApprovedAmount = async () => {
    if (!selectedApplication || !approvedAmountValue) return;

    try {
      const amount = parseFloat(approvedAmountValue);
      if (isNaN(amount) || amount < 0) {
        return;
      }

      const { error } = await supabase
        .from('claim_applications')
        .update({
          approved_amount: amount,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      setSelectedApplication({ ...selectedApplication, approved_amount: amount });
      setEditingApprovedAmount(false);
      fetchApplications();
      showNotification('success', 'Approved amount updated successfully!');
    } catch (err: any) {
      console.error('Error updating approved amount:', err);
      showNotification('error', 'Failed to update approved amount');
    }
  };

  const handleGenerateContract = async () => {
    if (!selectedApplication) return;

    try {
      setGeneratingContract(true);

      const contractText = `
LAWSUIT FUNDING AGREEMENT

This Lawsuit Funding Agreement ("Agreement") is entered into as of ${new Date().toLocaleDateString()}, by and between:

ClaimCashNow ("Funder")
AND
${selectedApplication.full_name} ("Claimant")

RECITALS:

WHEREAS, the Claimant is currently involved in legal proceedings relating to an incident that occurred on ${new Date(selectedApplication.accident_date).toLocaleDateString()};

WHEREAS, the Claimant has retained ${selectedApplication.attorney_name} of ${selectedApplication.attorney_firm} as legal counsel;

WHEREAS, the Funder agrees to provide non-recourse funding to the Claimant in connection with the aforementioned legal claim;

NOW, THEREFORE, in consideration of the mutual covenants and agreements contained herein, the parties agree as follows:

1. FUNDING AMOUNT
   The Funder agrees to provide the Claimant with ${formatCurrency(selectedApplication.approved_amount || 0)} ("Funding Amount").

2. REPAYMENT TERMS
   This is a non-recourse transaction. The Claimant's obligation to repay the Funding Amount, plus any applicable fees, is contingent solely upon the Claimant receiving a recovery in the legal claim.

3. ACCIDENT DETAILS
   Case Type: ${selectedApplication.accident_type?.replace('_', ' ').toUpperCase()}
   Accident Date: ${new Date(selectedApplication.accident_date).toLocaleDateString()}
   Requested Amount: ${formatCurrency(selectedApplication.requested_amount || 0)}
   Approved Amount: ${formatCurrency(selectedApplication.approved_amount || 0)}

4. ATTORNEY INFORMATION
   Attorney Name: ${selectedApplication.attorney_name}
   Law Firm: ${selectedApplication.attorney_firm}
   ${selectedApplication.attorney_email ? `Email: ${selectedApplication.attorney_email}` : ''}
   ${selectedApplication.attorney_phone ? `Phone: ${selectedApplication.attorney_phone}` : ''}

5. CLAIMANT INFORMATION
   Full Name: ${selectedApplication.full_name}
   Email: ${selectedApplication.email}
   Phone: ${selectedApplication.phone}
   Address: ${[selectedApplication.address, selectedApplication.city, selectedApplication.state, selectedApplication.zip_code].filter(Boolean).join(', ')}

6. FEES AND CHARGES
   The total amount to be repaid will include the Funding Amount plus applicable processing fees and charges as outlined in the attached Fee Schedule.

7. AUTHORIZATION
   The Claimant hereby authorizes their attorney to notify the Funder of any settlement, judgment, or other recovery, and to remit payment directly to the Funder from the proceeds.

8. REPRESENTATIONS AND WARRANTIES
   The Claimant represents and warrants that:
   a) All information provided is true and accurate
   b) There are no other funding agreements on this claim
   c) The attorney information provided is current and accurate

9. GOVERNING LAW
   This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction where the claim is pending.

10. ENTIRE AGREEMENT
    This Agreement constitutes the entire agreement between the parties and supersedes all prior negotiations, representations, or agreements.


CLAIMANT SIGNATURE:

_________________________________     Date: ________________
${selectedApplication.full_name}


FUNDER SIGNATURE:

_________________________________     Date: ________________
ClaimCashNow Representative


Generated on: ${new Date().toLocaleString()}
Agreement ID: ${selectedApplication.id}
Status: ${selectedApplication.status.toUpperCase()}
      `;

      // Create a blob and download
      const blob = new Blob([contractText], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Contract_${selectedApplication.full_name.replace(/\s+/g, '_')}_${Date.now()}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      showNotification('success', 'Contract generated and downloaded successfully!');
      setShowContractModal(false);
    } catch (err: any) {
      console.error('Error generating contract:', err);
      showNotification('error', 'Failed to generate contract');
    } finally {
      setGeneratingContract(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim() || !selectedApplication || !user) return;

    try {
      const noteData = {
        application_id: selectedApplication.id,
        sender_id: user.id,
        recipient_id: selectedApplication.user_id,
        topic: 'application',
        extension: 'note',
        subject: 'Internal Note',
        message: newNote,
        is_read: false,
        private: true
      };

      const { error } = await supabase
        .from('messages')
        .insert([noteData] as any);

      if (error) {
        console.error('Error details:', error);
        throw error;
      }

      setNewNote('');
      fetchActivityFeed(selectedApplication.id);
      showNotification('success', 'Note added successfully!');
    } catch (err: any) {
      console.error('Error adding note:', err);
      showNotification('error', `Failed to add note: ${err.message}`);
    }
  };

  const handleSendMessageToClaimant = async () => {
    if (!messageToClaimant.trim() || !selectedApplication || !user) return;

    try {
      const messageData = {
        application_id: selectedApplication.id,
        sender_id: user.id,
        recipient_id: selectedApplication.user_id,
        topic: 'application',
        extension: 'admin_message',
        subject: 'Message from Admin',
        message: messageToClaimant,
        is_read: false,
        private: false
      };

      const { error } = await supabase
        .from('messages')
        .insert([messageData] as any);

      if (error) {
        console.error('Error details:', error);
        throw error;
      }

      setMessageToClaimant('');
      setShowMessageModal(false);
      fetchActivityFeed(selectedApplication.id);
      showNotification('success', 'Message sent to claimant!');
    } catch (err: any) {
      console.error('Error sending message:', err);
      showNotification('error', `Failed to send message: ${err.message}`);
    }
  };

  const handleDocumentUpload = async (file: File) => {
    if (!selectedApplication || !user) return;

    try {
      setUploadingDocument(true);

      let documentType = 'other';
      const lowerName = file.name.toLowerCase();
      if (lowerName.includes('medical') || lowerName.includes('health')) {
        documentType = 'medical_records';
      } else if (lowerName.includes('police') || lowerName.includes('report')) {
        documentType = 'police_report';
      } else if (lowerName.includes('contract')) {
        documentType = 'contract';
      } else if (lowerName.includes('id') || lowerName.includes('license')) {
        documentType = 'identification';
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${selectedApplication.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('documents')
        .getPublicUrl(fileName);

      const { error: dbError } = await supabase
        .from('documents')
        .insert({
          application_id: selectedApplication.id,
          user_id: selectedApplication.user_id,
          document_type: documentType,
          file_name: file.name,
          file_url: publicUrl,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: user.id
        });

      if (dbError) throw dbError;

      await supabase.from('messages').insert([{
        application_id: selectedApplication.id,
        sender_id: user.id,
        recipient_id: selectedApplication.user_id,
        topic: 'application',
        extension: 'system',
        subject: 'Document Upload',
        message: `Document uploaded: ${file.name}`,
        is_read: false,
        private: false
      }] as any);

      fetchDocuments(selectedApplication.id);
      fetchActivityFeed(selectedApplication.id);
      showNotification('success', 'Document uploaded successfully!');
    } catch (err: any) {
      console.error('Error uploading document:', err);
      showNotification('error', `Failed to upload: ${err.message}`);
    } finally {
      setUploadingDocument(false);
    }
  };

  const filteredApplications = applications.filter(app => {
    // Status filter (multiple selection)
    if (statusFilter.length > 0 && !statusFilter.includes(app.status)) return false;

    // Created date filter
    if (createdDateFrom) {
      const createdDate = new Date(app.created_at);
      const filterDate = new Date(createdDateFrom);
      if (createdDate < filterDate) return false;
    }
    if (createdDateTo) {
      const createdDate = new Date(app.created_at);
      const filterDate = new Date(createdDateTo);
      if (createdDate > filterDate) return false;
    }

    // Accident date filter
    if (accidentDateFrom && app.accident_date) {
      const accidentDate = new Date(app.accident_date);
      const filterDate = new Date(accidentDateFrom);
      if (accidentDate < filterDate) return false;
    }
    if (accidentDateTo && app.accident_date) {
      const accidentDate = new Date(app.accident_date);
      const filterDate = new Date(accidentDateTo);
      if (accidentDate > filterDate) return false;
    }

    // Law firm filter
    if (lawFirmFilter && app.attorney_firm) {
      if (!app.attorney_firm.toLowerCase().includes(lawFirmFilter.toLowerCase())) return false;
    }

    // Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        app.full_name?.toLowerCase().includes(query) ||
        app.attorney_name?.toLowerCase().includes(query) ||
        app.attorney_firm?.toLowerCase().includes(query)
      );
    }
    return true;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-700';
      case 'underwriting': return 'bg-yellow-100 text-yellow-700';
      case 'approved': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      case 'funded': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'new': return <Clock className="w-4 h-4" />;
      case 'underwriting': return <AlertCircle className="w-4 h-4" />;
      case 'approved': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      case 'funded': return <DollarSign className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const shouldShowFilterSidebar = (mainTab === 'open_applications' || mainTab === 'rejected_applications') && !selectedApplication;

  return (
    <div className="flex h-full bg-transparent">
      {/* Notification Toast */}
      {notification.show && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top">
          <div className={`px-6 py-4 rounded-lg shadow-lg border-l-4 ${
            notification.type === 'success'
              ? 'bg-green-50 border-green-500 text-green-900'
              : notification.type === 'error'
              ? 'bg-red-50 border-red-500 text-red-900'
              : 'bg-blue-50 border-blue-500 text-blue-900'
          }`}>
            <div className="flex items-center gap-3">
              {notification.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
              {notification.type === 'error' && <XCircle className="w-5 h-5 text-red-600" />}
              {notification.type === 'info' && <AlertCircle className="w-5 h-5 text-blue-600" />}
              <p className="font-medium">{notification.message}</p>
              <button
                onClick={() => setNotification({ show: false, type: 'info', message: '' })}
                className="ml-4 text-gray-500 hover:text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Sidebar - Shows on open/rejected applications pages */}
      {shouldShowFilterSidebar && showFilters && (
        <div className="w-80 bg-white border-r border-gray-200 flex-shrink-0 overflow-y-auto">
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">Filters</h3>
              <button
                onClick={() => {
                  setStatusFilter([]);
                  setCreatedDateFrom('');
                  setCreatedDateTo('');
                  setAccidentDateFrom('');
                  setAccidentDateTo('');
                  setLawFirmFilter('');
                  setSearchQuery('');
                }}
                className="text-sm text-teal-600 hover:text-teal-700 font-medium"
              >
                Clear All
              </button>
            </div>

            {/* Search Bar */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search applications..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                />
              </div>
            </div>

            {/* Application Status */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Application Status</label>
              <div className="grid grid-cols-2 gap-2">
                {['new', 'underwriting', 'approved', 'rejected', 'funded'].map((status) => (
                  <label key={status} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={statusFilter.includes(status)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setStatusFilter([...statusFilter, status]);
                        } else {
                          setStatusFilter(statusFilter.filter(s => s !== status));
                        }
                      }}
                      className="w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                    />
                    <span className="text-sm text-gray-700 capitalize">{status}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Creation Date */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Creation Date</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">From</label>
                  <input
                    type="date"
                    value={createdDateFrom}
                    onChange={(e) => setCreatedDateFrom(e.target.value)}
                    className="w-full px-2 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">To</label>
                  <input
                    type="date"
                    value={createdDateTo}
                    onChange={(e) => setCreatedDateTo(e.target.value)}
                    className="w-full px-2 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Accident Date */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Accident Date</label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">From</label>
                  <input
                    type="date"
                    value={accidentDateFrom}
                    onChange={(e) => setAccidentDateFrom(e.target.value)}
                    className="w-full px-2 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">To</label>
                  <input
                    type="date"
                    value={accidentDateTo}
                    onChange={(e) => setAccidentDateTo(e.target.value)}
                    className="w-full px-2 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Law Firm */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Law Firm</label>
              <input
                type="text"
                value={lawFirmFilter}
                onChange={(e) => setLawFirmFilter(e.target.value)}
                placeholder="Enter law firm name..."
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Left Sidebar - Hidden when using AdminLayout */}
      <div className="hidden">
        <div className="p-6 flex items-center justify-between border-b border-teal-500/30">
          {sidebarOpen && (
            <div>
              <h1 className="text-2xl font-bold tracking-tight">ClaimCashNow</h1>
              <p className="text-xs text-teal-200 mt-0.5">Admin Portal</p>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-white hover:bg-teal-600 p-2 rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {/* Dashboard */}
          <button
            onClick={() => {
              setMainTab('dashboard');
              setSelectedApplication(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              mainTab === 'dashboard'
                ? 'bg-white text-teal-700 shadow-lg'
                : 'hover:bg-teal-600/50 text-white'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium text-sm">Dashboard</span>}
          </button>

          {/* Applications with submenu */}
          <div>
            <button
              onClick={() => setApplicationsMenuOpen(!applicationsMenuOpen)}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl transition-all text-white hover:bg-teal-600/50`}
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5" />
                {sidebarOpen && <span className="font-medium text-sm">Applications</span>}
              </div>
              {sidebarOpen && (
                applicationsMenuOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
              )}
            </button>

            {applicationsMenuOpen && sidebarOpen && (
              <div className="ml-4 mt-1 space-y-1">
                <button
                  onClick={() => {
                    setMainTab('open_applications');
                    setSelectedApplication(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all text-sm ${
                    mainTab === 'open_applications'
                      ? 'bg-white text-teal-700 shadow-md'
                      : 'hover:bg-teal-600/50 text-white'
                  }`}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>Open Applications</span>
                </button>
                <button
                  onClick={() => {
                    setMainTab('rejected_applications');
                    setSelectedApplication(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all text-sm ${
                    mainTab === 'rejected_applications'
                      ? 'bg-white text-teal-700 shadow-md'
                      : 'hover:bg-teal-600/50 text-white'
                  }`}
                >
                  <XOctagon className="w-4 h-4" />
                  <span>Rejected Applications</span>
                </button>
              </div>
            )}
          </div>

          {/* Portfolio */}
          <button
            onClick={() => {
              setMainTab('portfolio');
              setSelectedApplication(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              mainTab === 'portfolio'
                ? 'bg-white text-teal-700 shadow-lg'
                : 'hover:bg-teal-600/50 text-white'
            }`}
          >
            <Briefcase className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium text-sm">Portfolio</span>}
          </button>

          {/* Reports */}
          <button
            onClick={() => {
              setMainTab('reports');
              setSelectedApplication(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              mainTab === 'reports'
                ? 'bg-white text-teal-700 shadow-lg'
                : 'hover:bg-teal-600/50 text-white'
            }`}
          >
            <FileBarChart className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium text-sm">Reports</span>}
          </button>

          {/* Search Bar */}
          {sidebarOpen && (
            <div className="pt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-teal-200" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-teal-600/50 text-white placeholder-teal-200 border border-teal-500/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/30 text-sm"
                />
              </div>
            </div>
          )}

          {/* Create Application Button */}
          <button
            onClick={() => window.location.href = '/apply'}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-white text-teal-700 rounded-xl hover:bg-teal-50 transition-all shadow-lg font-medium text-sm mt-4"
          >
            <PlusCircle className="w-5 h-5" />
            {sidebarOpen && <span>Create Application</span>}
          </button>
        </nav>

        <div className="p-4 border-t border-teal-500/30 space-y-2">
          <div className={`${sidebarOpen ? 'mb-3' : ''}`}>
            {sidebarOpen && (
              <div className="px-3 mb-3">
                <p className="text-xs text-teal-200 mb-1">Signed in as</p>
                <p className="text-sm font-medium truncate">{user?.email}</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setMainTab('dashboard')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-teal-600/50 transition-colors text-white"
          >
            <Settings className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium text-sm">Profile Setting</span>}
          </button>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-teal-600/50 transition-colors text-white"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span className="font-medium text-sm">Sign Out</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50 px-8 py-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6 flex-1">
              {(mainTab === 'open_applications' || mainTab === 'rejected_applications') && !selectedApplication && (
                <div className="relative flex-1 max-w-xl">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by plaintiff name, attorney, or law firm..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all text-sm"
                  />
                </div>
              )}
              <button
                onClick={() => {
                  fetchApplications();
                  calculateStats();
                }}
                className="flex items-center gap-2 px-5 py-3 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all text-sm font-medium text-gray-700"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>
        </header>

        {/* Content Area - Will continue in next part */}
        <div className="flex-1 overflow-auto">
          {/* Dashboard View */}
          {mainTab === 'dashboard' && !selectedApplication && (
            <DashboardPage
              applications={applications}
              stats={stats}
              monthlyStats={monthlyStats}
              onSelectApplication={(app) => {
                setSelectedApplication(app);
                setMainTab('applications');
              }}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
              getStatusColor={getStatusColor}
              getStatusIcon={getStatusIcon}
            />
          )}

          {/* Dashboard View - Old */}
          {false && mainTab === 'dashboard' && !selectedApplication && (
            <div className="p-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Overview</h1>
                <p className="text-gray-600">Welcome back! Here's what's happening with your claims.</p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      monthlyStats.totalGrowth >= 0
                        ? 'text-green-600 bg-green-50'
                        : 'text-red-600 bg-red-50'
                    }`}>
                      {monthlyStats.totalGrowth >= 0 ? '+' : ''}{monthlyStats.totalGrowth.toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Total Applications</h3>
                  <p className="text-3xl font-bold text-gray-900">{stats.totalApplications}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                      <Clock className="w-6 h-6 text-yellow-600" />
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      monthlyStats.openGrowth >= 0
                        ? 'text-green-600 bg-green-50'
                        : 'text-red-600 bg-red-50'
                    }`}>
                      {monthlyStats.openGrowth >= 0 ? '+' : ''}{monthlyStats.openGrowth.toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Open Applications</h3>
                  <p className="text-3xl font-bold text-gray-900">{stats.openApplications}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-green-600" />
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      monthlyStats.portfolioGrowth >= 0
                        ? 'text-green-600 bg-green-50'
                        : 'text-red-600 bg-red-50'
                    }`}>
                      {monthlyStats.portfolioGrowth >= 0 ? '+' : ''}{monthlyStats.portfolioGrowth.toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Portfolio Value</h3>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.portfolioValue)}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-purple-600" />
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      monthlyStats.avgFundingGrowth >= 0
                        ? 'text-green-600 bg-green-50'
                        : 'text-red-600 bg-red-50'
                    }`}>
                      {monthlyStats.avgFundingGrowth >= 0 ? '+' : ''}{monthlyStats.avgFundingGrowth.toFixed(1)}%
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Funding</h3>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.avgFundingAmount)}</p>
                </div>
              </div>

              {/* Status Breakdown and Recent Applications */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Applications by Status</h2>
                  <div className="space-y-4">
                    {[
                      { status: 'new', label: 'New', count: applications.filter(a => a.status === 'new').length, color: 'blue' },
                      { status: 'underwriting', label: 'Underwriting', count: applications.filter(a => a.status === 'underwriting').length, color: 'yellow' },
                      { status: 'approved', label: 'Approved', count: stats.approvedApplications, color: 'green' },
                      { status: 'rejected', label: 'Rejected', count: stats.rejectedApplications, color: 'red' },
                      { status: 'funded', label: 'Funded', count: applications.filter(a => a.status === 'funded').length, color: 'purple' }
                    ].map((item) => (
                      <div key={item.status} className={`flex items-center justify-between p-4 bg-${item.color}-50 rounded-xl hover:bg-${item.color}-100 transition-colors cursor-pointer`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 bg-${item.color}-100 rounded-lg flex items-center justify-center`}>
                            {getStatusIcon(item.status)}
                          </div>
                          <span className="font-semibold text-gray-900 text-sm">{item.label}</span>
                        </div>
                        <span className={`text-2xl font-bold text-${item.color}-700`}>{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Recent Applications</h2>
                  <div className="space-y-3">
                    {applications.slice(0, 5).map(app => (
                      <div
                        key={app.id}
                        onClick={() => {
                          setSelectedApplication(app);
                          setMainTab('applications');
                        }}
                        className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-xl cursor-pointer transition-all group"
                      >
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 text-sm group-hover:text-teal-600 transition-colors">{app.plaintiff_name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{formatDate(app.created_at)}</p>
                        </div>
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${getStatusColor(app.status)} flex items-center gap-1.5`}>
                          {getStatusIcon(app.status)}
                          {app.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Applications/Portfolio View - List */}
          {(mainTab === 'applications' || mainTab === 'portfolio') && !selectedApplication && (
            <div className="p-8">
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {mainTab === 'applications' ? 'All Applications' : 'Portfolio Items'}
                </h1>
                <p className="text-gray-600">
                  {filteredApplications.length} {mainTab === 'applications' ? 'applications' : 'portfolio items'} found
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {filteredApplications
                  .filter(app => mainTab === 'portfolio' ? ['approved', 'funded'].includes(app.status) : true)
                  .map(app => (
                  <div
                    key={app.id}
                    onClick={() => setSelectedApplication(app)}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-teal-600 transition-colors">
                            {app.plaintiff_name}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)} flex items-center gap-1.5`}>
                            {getStatusIcon(app.status)}
                            {app.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500 text-xs mb-1">Case Type</p>
                            <p className="text-gray-900 font-medium capitalize">{app.case_type?.replace('_', ' ')}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs mb-1">Attorney</p>
                            <p className="text-gray-900 font-medium">{app.attorney_name}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs mb-1">Law Firm</p>
                            <p className="text-gray-900 font-medium">{app.law_firm}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs mb-1">Requested</p>
                            <p className="text-gray-900 font-bold">{formatCurrency(app.requested_amount || 0)}</p>
                          </div>
                        </div>
                      </div>
                      <Eye className="w-5 h-5 text-gray-400 group-hover:text-teal-600 transition-colors ml-4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Single Application Detail View */}
          {selectedApplication && (
            <div className="p-8">
              <div className="mb-6">
                <button
                  onClick={() => setSelectedApplication(null)}
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
                >
                  <ArrowRight className="w-5 h-5 rotate-180" />
                  Back to List
                </button>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">{selectedApplication.full_name}</h1>
                    <p className="text-gray-600">Application ID: {selectedApplication.id.slice(0, 8)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={selectedApplication.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      className="px-4 py-2 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
                    >
                      <option value="new">NEW</option>
                      <option value="underwriting">UNDERWRITING</option>
                      <option value="approved">APPROVED</option>
                      <option value="rejected">REJECTED</option>
                      <option value="funded">FUNDED</option>
                    </select>
                    <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(selectedApplication.status)} flex items-center gap-2`}>
                      {getStatusIcon(selectedApplication.status)}
                      {selectedApplication.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tab Navigation for Details */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
                <div className="border-b border-gray-200">
                  <nav className="flex space-x-1 px-6 overflow-x-auto">
                    {[
                      { id: 'details', label: 'Details', icon: FileText },
                      { id: 'underwriting', label: 'Underwriting', icon: Shield },
                      { id: 'applications', label: 'Applications', icon: FileText },
                      { id: 'liens', label: 'Liens', icon: Building },
                      { id: 'documents', label: 'Documents', icon: Upload },
                      { id: 'messages', label: 'Messages', icon: MessageSquare }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setDetailTab(tab.id as DetailTab)}
                        className={`flex items-center space-x-2 py-4 px-6 border-b-2 font-medium text-sm transition-all duration-200 ${
                          detailTab === tab.id
                            ? 'border-teal-500 text-teal-600'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <tab.icon className="w-5 h-5" />
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </nav>
                </div>

                <div className="p-8">
                  {/* Details Tab */}
                  {detailTab === 'details' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl p-6">
                          <h3 className="text-sm font-semibold text-gray-600 mb-2">Requested Amount</h3>
                          <p className="text-3xl font-bold text-gray-900">{formatCurrency(selectedApplication.requested_amount || 0)}</p>
                        </div>
                        {selectedApplication.approved_amount && (
                          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
                            <h3 className="text-sm font-semibold text-gray-600 mb-2">Approved Amount</h3>
                            <p className="text-3xl font-bold text-gray-900">{formatCurrency(selectedApplication.approved_amount)}</p>
                          </div>
                        )}
                      </div>

                      <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Plaintiff Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-500">Name</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.full_name}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Phone</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.phone || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Email</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.email || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Date of Birth</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.date_of_birth || 'N/A'}</p>
                          </div>
                          <div className="col-span-2">
                            <label className="text-sm text-gray-500">Address</label>
                            <p className="text-gray-900 font-medium">
                              {[selectedApplication.address, selectedApplication.city, selectedApplication.state, selectedApplication.zip_code]
                                .filter(Boolean)
                                .join(', ') || 'N/A'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Accident Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-500">Accident Date</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.accident_date || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Accident Type</label>
                            <p className="text-gray-900 font-medium capitalize">{selectedApplication.accident_type?.replace('_', ' ') || 'N/A'}</p>
                          </div>
                          <div className="col-span-2">
                            <label className="text-sm text-gray-500">Accident Location</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.accident_location || 'N/A'}</p>
                          </div>
                          <div className="col-span-2">
                            <label className="text-sm text-gray-500">Accident Details</label>
                            <p className="text-gray-900">{selectedApplication.accident_details || 'N/A'}</p>
                          </div>
                          <div className="col-span-2">
                            <label className="text-sm text-gray-500">Injury Description</label>
                            <p className="text-gray-900">{selectedApplication.injury_description || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Medical Treatment</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.medical_treatment || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Estimated Settlement</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.estimated_settlement ? formatCurrency(selectedApplication.estimated_settlement) : 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Attorney Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-500">Attorney Name</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.attorney_name || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Law Firm</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.attorney_firm || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Attorney Phone</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.attorney_phone || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500">Attorney Email</label>
                            <p className="text-gray-900 font-medium">{selectedApplication.attorney_email || 'N/A'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl border border-gray-200 p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Funding Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm text-gray-500">Requested Amount</label>
                            <p className="text-2xl font-bold text-gray-900">{formatCurrency(selectedApplication.requested_amount || 0)}</p>
                          </div>
                          {selectedApplication.approved_amount && (
                            <div>
                              <label className="text-sm text-gray-500">Approved Amount</label>
                              <p className="text-2xl font-bold text-green-700">{formatCurrency(selectedApplication.approved_amount)}</p>
                            </div>
                          )}
                          <div className="col-span-2">
                            <label className="text-sm text-gray-500">Funding Purpose</label>
                            <p className="text-gray-900">{selectedApplication.funding_purpose || 'N/A'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Underwriting Tab */}
                  {detailTab === 'underwriting' && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-gray-900">Underwriting Evaluation</h3>
                        <button
                          onClick={() => setShowUnderwritingModal(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                        >
                          {underwritingData ? 'Edit Evaluation' : 'Add Evaluation'}
                        </button>
                      </div>
                      {underwritingData ? (
                        <div className="space-y-4">
                          <div className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-xl border border-teal-200 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">🧾 Underwriter Evaluation</h3>
                            <div className="grid grid-cols-2 gap-6">
                              <div>
                                <label className="text-sm text-gray-600 font-medium">Projected Gross Settlement Value</label>
                                <p className="text-2xl font-bold text-teal-700">{underwritingData.projected_settlement ? formatCurrency(underwritingData.projected_settlement) : 'N/A'}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-600 font-medium">Expected Settlement Date</label>
                                <p className="text-lg font-semibold text-gray-900">{underwritingData.expected_settlement_date || 'N/A'}</p>
                              </div>
                              <div className="col-span-2">
                                <label className="text-sm text-gray-600 font-medium">Underwriter Summary</label>
                                <p className="text-gray-900 mt-1">{underwritingData.summary || 'No summary available'}</p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Underwriter Case Summary Analysis</h3>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-blue-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Coverage/Limits</h4>
                                <div className="flex items-center gap-1 mb-2">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-6 h-6 ${
                                        star <= Math.round((underwritingData.coverage_rating || 0) / 2)
                                          ? 'fill-blue-500 text-blue-500'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <p className="text-sm text-gray-600">{underwritingData.coverage_notes || 'No notes'}</p>
                              </div>

                              <div className="bg-green-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Liability</h4>
                                <div className="flex items-center gap-1 mb-2">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-6 h-6 ${
                                        star <= Math.round((underwritingData.liability_rating || 0) / 2)
                                          ? 'fill-green-500 text-green-500'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <p className="text-sm text-gray-600">{underwritingData.liability_notes || 'No notes'}</p>
                              </div>

                              <div className="bg-purple-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Damages/Injuries</h4>
                                <div className="flex items-center gap-1 mb-2">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-6 h-6 ${
                                        star <= Math.round((underwritingData.damages_rating || 0) / 2)
                                          ? 'fill-purple-500 text-purple-500'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <p className="text-sm text-gray-600">{underwritingData.damages_notes || 'No notes'}</p>
                              </div>

                              <div className="bg-orange-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Causation/Records</h4>
                                <div className="flex items-center gap-1 mb-2">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-6 h-6 ${
                                        star <= Math.round((underwritingData.causation_rating || 0) / 2)
                                          ? 'fill-orange-500 text-orange-500'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                                <p className="text-sm text-gray-600">{underwritingData.causation_notes || 'No notes'}</p>
                              </div>

                              <div className="bg-yellow-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Additional Liens/Prior Funding</h4>
                                <p className="text-sm text-gray-600">{underwritingData.additional_liens || 'No additional liens'}</p>
                              </div>

                              <div className="bg-pink-50 rounded-xl p-4">
                                <h4 className="font-semibold text-gray-900 mb-2">Overall Score</h4>
                                <div className="flex items-center gap-1 mb-2">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-8 h-8 ${
                                        star <= Math.round((underwritingData.overall_score || 0) / 2)
                                          ? 'fill-pink-500 text-pink-500'
                                          : 'text-gray-300'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">⚖️ Additional Legal & Insight Fields</h3>
                            <div className="space-y-4">
                              <div>
                                <label className="text-sm text-gray-600 font-medium">Statute of Limitations</label>
                                <p className="text-gray-900 mt-1">{underwritingData.statute_limitations || 'Not specified'}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-600 font-medium">MVA Underwriting Insight</label>
                                <p className="text-gray-900 mt-1">{underwritingData.mva_insight || 'No insights provided'}</p>
                              </div>
                              <div>
                                <label className="text-sm text-gray-600 font-medium">Disclaimer</label>
                                <p className="text-gray-900 mt-1">{underwritingData.disclaimer || 'No disclaimer'}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-gray-50 rounded-xl">
                          <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500">No underwriting evaluation yet</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Liens Tab */}
                  {detailTab === 'liens' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Liens</h3>
                        <button
                          onClick={() => setShowLienModal(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                          Add Lien
                        </button>
                      </div>
                      {liens.length === 0 ? (
                        <div className="text-center py-12 bg-gray-50 rounded-xl">
                          <Building className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500">No liens recorded</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {liens.map((lien) => (
                            <div key={lien.id} className="bg-white rounded-xl border border-gray-200 p-4">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <h4 className="font-semibold text-gray-900">{lien.creditor_name}</h4>
                                  <p className="text-sm text-gray-600 mt-1">{lien.lien_type?.replace('_', ' ').toUpperCase()}</p>
                                  <p className="text-lg font-bold text-gray-900 mt-2">{formatCurrency(lien.lien_amount || 0)}</p>
                                  {lien.lien_id && <p className="text-xs text-gray-500 mt-1">ID: {lien.lien_id}</p>}
                                </div>
                                <button
                                  onClick={() => {
                                    setEditingLien(lien);
                                    setShowLienModal(true);
                                  }}
                                  className="text-teal-600 hover:text-teal-700 text-sm font-medium"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Documents Tab */}
                  {detailTab === 'documents' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Documents</h3>
                        <div>
                          <input
                            type="file"
                            id="admin-doc-upload"
                            multiple
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length > 0 && files[0]) {
                                handleDocumentUpload(files[0]);
                              }
                            }}
                            className="hidden"
                          />
                          <label
                            htmlFor="admin-doc-upload"
                            className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors cursor-pointer"
                          >
                            <Upload className="w-4 h-4" />
                            Upload Document
                          </label>
                        </div>
                      </div>
                      {documents.length === 0 ? (
                        <div className="text-center py-12 bg-gray-50 rounded-xl">
                          <Upload className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500">No documents uploaded</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {documents.map((doc) => (
                            <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-4 hover:border-teal-300 transition-colors">
                              <div className="flex items-start gap-3">
                                <FileText className="w-8 h-8 text-gray-400" />
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900">{doc.file_name}</h4>
                                  <p className="text-sm text-gray-500 mt-1">{doc.document_type?.replace('_', ' ').toUpperCase()}</p>
                                  <p className="text-xs text-gray-400 mt-1">{formatDate(doc.created_at)}</p>
                                  {doc.file_url && (
                                    <a
                                      href={doc.file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-2 mt-2 text-sm text-teal-600 hover:text-teal-700 font-medium"
                                    >
                                      <Eye className="w-4 h-4" />
                                      View Document
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Applications Tab (Inside Single Application View) */}
                  {detailTab === 'applications' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="text-sm text-gray-500 mb-1 block">Name</label>
                          <p className="text-gray-900 font-medium text-lg">{selectedApplication.full_name}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-500 mb-1 block">Created Date</label>
                          <p className="text-gray-900 font-medium">{formatDate(selectedApplication.created_at)}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-500 mb-1 block">Requested Amount</label>
                          <p className="text-gray-900 font-bold text-xl">{formatCurrency(selectedApplication.requested_amount || 0)}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-500 mb-1 block">Approved Amount</label>
                          {editingApprovedAmount ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                value={approvedAmountValue}
                                onChange={(e) => setApprovedAmountValue(e.target.value)}
                                placeholder="Enter amount"
                                className="flex-1 px-3 py-2 border-2 border-teal-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 text-lg font-bold"
                              />
                              <button
                                onClick={handleUpdateApprovedAmount}
                                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => {
                                  setEditingApprovedAmount(false);
                                  setApprovedAmountValue('');
                                }}
                                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <p className="text-gray-900 font-bold text-xl">{formatCurrency(selectedApplication.approved_amount || 0)}</p>
                              <button
                                onClick={() => {
                                  setEditingApprovedAmount(true);
                                  setApprovedAmountValue((selectedApplication.approved_amount || 0).toString());
                                }}
                                className="text-sm text-teal-600 hover:text-teal-700 font-medium underline"
                              >
                                Edit
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-gray-200 pt-6">
                        <label className="text-sm font-medium text-gray-700 mb-2 block">Change Application Status</label>
                        <div className="flex items-center gap-4">
                          <select
                            value={selectedApplication.status}
                            onChange={(e) => handleStatusChange(e.target.value)}
                            className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
                          >
                            <option value="new">NEW</option>
                            <option value="underwriting">UNDERWRITING</option>
                            <option value="approved">APPROVED</option>
                            <option value="rejected">REJECTED</option>
                            <option value="funded">FUNDED</option>
                          </select>

                          {selectedApplication.status === 'approved' && (
                            <button
                              onClick={handleGenerateContract}
                              disabled={generatingContract}
                              className="px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors font-medium flex items-center gap-2 shadow-md disabled:opacity-50"
                            >
                              <FileText className="w-5 h-5" />
                              {generatingContract ? 'Generating...' : 'Generate Contract'}
                            </button>
                          )}
                        </div>
                      </div>

                      {selectedApplication.status === 'approved' && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
                          <CheckCircle className="w-6 h-6 text-green-600" />
                          <div>
                            <p className="font-semibold text-green-900">Application Approved</p>
                            <p className="text-sm text-green-700">You can now generate a contract for this application.</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Messages Tab */}
                  {detailTab === 'messages' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Messages</h3>
                        <button
                          onClick={() => setShowMessageModal(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Send Message
                        </button>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-6 max-h-96 overflow-y-auto">
                        {activityFeed.length === 0 ? (
                          <p className="text-center text-gray-500 py-8">No messages yet</p>
                        ) : (
                          <div className="space-y-4">
                            {activityFeed.map((activity) => (
                              <div key={activity.id} className={`rounded-xl p-4 ${
                                activity.private ? 'bg-yellow-50 border border-yellow-200' : 'bg-white border border-gray-200'
                              }`}>
                                <div className="flex items-start gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                    activity.private ? 'bg-yellow-100' : 'bg-teal-100'
                                  }`}>
                                    <MessageSquare className={`w-4 h-4 ${
                                      activity.private ? 'text-yellow-600' : 'text-teal-600'
                                    }`} />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <p className="text-sm font-semibold text-gray-700">{activity.subject || 'Message'}</p>
                                      {activity.private && (
                                        <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-0.5 rounded-full font-medium">
                                          Internal Note
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm text-gray-900">{activity.message}</p>
                                    <p className="text-xs text-gray-500 mt-1">{formatDate(activity.created_at)}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={newNote}
                          onChange={(e) => setNewNote(e.target.value)}
                          placeholder="Add an internal note..."
                          className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                          onKeyPress={(e) => e.key === 'Enter' && handleAddNote()}
                        />
                        <button
                          onClick={handleAddNote}
                          disabled={!newNote.trim()}
                          className="px-6 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          <Send className="w-4 h-4" />
                          Add Note
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Analytics Tab */}
          {mainTab === 'analytics' && !selectedApplication && (
            <div className="p-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics</h1>
                <p className="text-gray-600">Detailed insights and performance metrics</p>
              </div>

              {/* Key Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <FileText className="w-8 h-8 opacity-80" />
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-medium opacity-90 mb-2">Total Applications</h3>
                  <p className="text-4xl font-bold">{stats.totalApplications}</p>
                  <p className="text-sm opacity-75 mt-2">All time</p>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <CheckCircle className="w-8 h-8 opacity-80" />
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-medium opacity-90 mb-2">Approval Rate</h3>
                  <p className="text-4xl font-bold">
                    {stats.totalApplications > 0 ? ((stats.approvedApplications / stats.totalApplications) * 100).toFixed(1) : 0}%
                  </p>
                  <p className="text-sm opacity-75 mt-2">{stats.approvedApplications} approved</p>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-4">
                    <DollarSign className="w-8 h-8 opacity-80" />
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-medium opacity-90 mb-2">Total Funded</h3>
                  <p className="text-4xl font-bold">{formatCurrency(stats.portfolioValue)}</p>
                  <p className="text-sm opacity-75 mt-2">Portfolio value</p>
                </div>
              </div>

              {/* Status Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Application Status Distribution</h2>
                  <div className="space-y-4">
                    {[
                      { status: 'new', label: 'New Applications', count: applications.filter(a => a.status === 'new').length, color: 'bg-blue-500', percentage: (applications.filter(a => a.status === 'new').length / Math.max(applications.length, 1)) * 100 },
                      { status: 'underwriting', label: 'In Underwriting', count: applications.filter(a => a.status === 'underwriting').length, color: 'bg-yellow-500', percentage: (applications.filter(a => a.status === 'underwriting').length / Math.max(applications.length, 1)) * 100 },
                      { status: 'approved', label: 'Approved', count: stats.approvedApplications, color: 'bg-green-500', percentage: (stats.approvedApplications / Math.max(applications.length, 1)) * 100 },
                      { status: 'rejected', label: 'Rejected', count: stats.rejectedApplications, color: 'bg-red-500', percentage: (stats.rejectedApplications / Math.max(applications.length, 1)) * 100 },
                      { status: 'funded', label: 'Funded', count: applications.filter(a => a.status === 'funded').length, color: 'bg-purple-500', percentage: (applications.filter(a => a.status === 'funded').length / Math.max(applications.length, 1)) * 100 }
                    ].map((item) => (
                      <div key={item.status} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-700">{item.label}</span>
                          <span className="text-gray-900 font-semibold">{item.count} ({item.percentage.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                          <div className={`${item.color} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${item.percentage}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Funding Statistics</h2>
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">Average Funding Amount</span>
                        <span className="text-xl font-bold text-gray-900">{formatCurrency(stats.avgFundingAmount)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-green-600">
                        <TrendingUp className="w-4 h-4" />
                        <span>+{monthlyStats.avgFundingGrowth.toFixed(1)}% from last month</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">Total Portfolio Value</span>
                        <span className="text-xl font-bold text-gray-900">{formatCurrency(stats.portfolioValue)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-green-600">
                        <TrendingUp className="w-4 h-4" />
                        <span>+{monthlyStats.portfolioGrowth.toFixed(1)}% from last month</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-600">Open Applications</span>
                        <span className="text-xl font-bold text-gray-900">{stats.openApplications}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-blue-600">
                        <Clock className="w-4 h-4" />
                        <span>Pending review</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Recent Applications</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Claimant</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Amount</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.slice(0, 10).map((app) => (
                        <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors" onClick={() => {
                          setSelectedApplication(app);
                          setMainTab('applications');
                        }}>
                          <td className="py-3 px-4 text-sm text-gray-900 font-medium">{app.full_name}</td>
                          <td className="py-3 px-4 text-sm text-gray-600">{formatDate(app.created_at)}</td>
                          <td className="py-3 px-4 text-sm text-gray-900 font-semibold">{formatCurrency(app.requested_amount || 0)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                              {app.status.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Portfolio Tab */}
          {mainTab === 'portfolio' && !selectedApplication && (
            <PortfolioPage
              applications={applications}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
              onSelectApplication={(app) => {
                setSelectedApplication(app);
                setMainTab('portfolio');
              }}
            />
          )}

          {/* Portfolio Tab - Old */}
          {false && mainTab === 'portfolio' && !selectedApplication && (
            <div className="p-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Portfolio Management</h1>
                <p className="text-gray-600">Track and manage funded applications</p>
              </div>

              {/* Portfolio Overview */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                      <Briefcase className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Total Portfolio</h3>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.portfolioValue)}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Funded Cases</h3>
                  <p className="text-3xl font-bold text-gray-900">{applications.filter(a => a.status === 'funded').length}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <DollarSign className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Case Value</h3>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(stats.avgFundingAmount)}</p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-yellow-600" />
                    </div>
                  </div>
                  <h3 className="text-sm font-medium text-gray-600 mb-1">Growth Rate</h3>
                  <p className="text-3xl font-bold text-gray-900">{monthlyStats.portfolioGrowth.toFixed(1)}%</p>
                </div>
              </div>

              {/* Funded Applications List */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Funded Applications</h2>
                <div className="grid grid-cols-1 gap-4">
                  {applications.filter(app => app.status === 'funded' || app.status === 'approved').map((app) => (
                    <div
                      key={app.id}
                      className="border border-gray-200 rounded-xl p-6 hover:border-teal-300 hover:shadow-md transition-all cursor-pointer"
                      onClick={() => {
                        setSelectedApplication(app);
                        setMainTab('applications');
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">{app.full_name}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                              {app.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Funded Amount</p>
                              <p className="text-lg font-bold text-gray-900">{formatCurrency(app.approved_amount || app.requested_amount || 0)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Accident Type</p>
                              <p className="text-sm font-medium text-gray-700 capitalize">{app.accident_type?.replace('_', ' ') || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Attorney</p>
                              <p className="text-sm font-medium text-gray-700">{app.attorney_name || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500 mb-1">Funded Date</p>
                              <p className="text-sm font-medium text-gray-700">{app.funding_date ? formatDate(app.funding_date) : formatDate(app.created_at)}</p>
                            </div>
                          </div>
                        </div>
                        <Eye className="w-6 h-6 text-gray-400 ml-6" />
                      </div>
                    </div>
                  ))}
                  {applications.filter(app => app.status === 'funded' || app.status === 'approved').length === 0 && (
                    <div className="text-center py-12">
                      <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">No funded applications yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Open Applications Tab */}
          {mainTab === 'open_applications' && !selectedApplication && (
            <div className="p-8 space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Open Applications</h1>
                <p className="text-gray-600">Applications currently under review</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Name</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Created</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Requested Amt</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Approved Amt</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Status</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Law Firm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.filter(app => ['new', 'underwriting'].includes(app.status)).map((app) => (
                        <tr
                          key={app.id}
                          className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => {
                            setSelectedApplication(app);
                            setMainTab('applications');
                          }}
                        >
                          <td className="py-4 px-6 text-sm font-medium text-gray-900">{app.full_name}</td>
                          <td className="py-4 px-6 text-sm text-gray-600">{formatDate(app.created_at)}</td>
                          <td className="py-4 px-6 text-sm font-semibold text-gray-900">{formatCurrency(app.requested_amount || 0)}</td>
                          <td className="py-4 px-6 text-sm font-semibold text-gray-900">{formatCurrency(app.approved_amount || 0)}</td>
                          <td className="py-4 px-6">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                              {app.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-sm text-gray-700">{app.attorney_firm || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredApplications.filter(app => ['new', 'underwriting'].includes(app.status)).length === 0 && (
                  <div className="text-center py-12">
                    <FolderOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No open applications found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Rejected Applications Tab */}
          {mainTab === 'rejected_applications' && !selectedApplication && (
            <div className="p-8 space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Rejected Applications</h1>
                <p className="text-gray-600">Applications that were not approved</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Name</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Created</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Requested Amt</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Approved Amt</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Status</th>
                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Law Firm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.filter(app => app.status === 'rejected').map((app) => (
                        <tr
                          key={app.id}
                          className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => {
                            setSelectedApplication(app);
                            setMainTab('applications');
                          }}
                        >
                          <td className="py-4 px-6 text-sm font-medium text-gray-900">{app.full_name}</td>
                          <td className="py-4 px-6 text-sm text-gray-600">{formatDate(app.created_at)}</td>
                          <td className="py-4 px-6 text-sm font-semibold text-gray-900">{formatCurrency(app.requested_amount || 0)}</td>
                          <td className="py-4 px-6 text-sm font-semibold text-gray-900">{formatCurrency(app.approved_amount || 0)}</td>
                          <td className="py-4 px-6">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                              {app.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-sm text-gray-700">{app.attorney_firm || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredApplications.filter(app => app.status === 'rejected').length === 0 && (
                  <div className="text-center py-12">
                    <XOctagon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No rejected applications found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Reports Tab */}
          {mainTab === 'reports' && !selectedApplication && (
            <ReportsPage
              applications={applications}
              formatCurrency={formatCurrency}
              formatDate={formatDate}
            />
          )}

          {/* Reports Tab - Old */}
          {false && mainTab === 'reports' && !selectedApplication && (
            <div className="p-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports</h1>
                <p className="text-gray-600">Generate and view application reports</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer">
                  <FileBarChart className="w-12 h-12 text-blue-600 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Applications Report</h3>
                  <p className="text-sm text-gray-600 mb-4">Comprehensive report of all applications with status breakdown</p>
                  <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    Generate Report
                  </button>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer">
                  <DollarSign className="w-12 h-12 text-green-600 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Financial Report</h3>
                  <p className="text-sm text-gray-600 mb-4">Detailed financial summary including funding amounts and fees</p>
                  <button className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
                    Generate Report
                  </button>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow cursor-pointer">
                  <TrendingUp className="w-12 h-12 text-purple-600 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Performance Report</h3>
                  <p className="text-sm text-gray-600 mb-4">Analytics and performance metrics over time</p>
                  <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                    Generate Report
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Message Modal */}
      {showMessageModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Message to Claimant</h2>
              <button
                onClick={() => setShowMessageModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              value={messageToClaimant}
              onChange={(e) => setMessageToClaimant(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none text-sm"
              rows={4}
              placeholder="Type your message to the claimant..."
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => setShowMessageModal(false)}
                className="px-4 py-2.5 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSendMessageToClaimant}
                className="px-4 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium"
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lien Modal */}
      {showLienModal && (
        <LienModal
          lien={editingLien}
          onSave={async (lienData) => {
            if (!selectedApplication || !user) return;
            try {
              if (editingLien?.id) {
                await supabase.from('liens').update(lienData).eq('id', editingLien.id);
              } else {
                await supabase.from('liens').insert({ ...lienData, claim_id: selectedApplication.id });
              }
              fetchLiens(selectedApplication.id);
              setShowLienModal(false);
              setEditingLien(null);
              showNotification('success', 'Lien saved successfully!');
            } catch (err: any) {
              showNotification('error', `Failed to save lien: ${err.message}`);
            }
          }}
          onClose={() => {
            setShowLienModal(false);
            setEditingLien(null);
          }}
        />
      )}

      {/* Underwriting Modal */}
      {showUnderwritingModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <h2 className="text-xl font-semibold text-gray-900">Underwriting Evaluation</h2>
              <button
                onClick={() => setShowUnderwritingModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Summary</label>
                <textarea
                  value={underwritingForm.summary}
                  onChange={(e) => setUnderwritingForm({ ...underwritingForm, summary: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  rows={3}
                  placeholder="Overall case summary..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Projected Settlement</label>
                  <input
                    type="number"
                    step="0.01"
                    value={underwritingForm.projected_settlement}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, projected_settlement: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="$0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Expected Settlement Date</label>
                  <input
                    type="date"
                    value={underwritingForm.expected_settlement_date}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, expected_settlement_date: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Coverage Rating (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={underwritingForm.coverage_rating}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, coverage_rating: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <textarea
                    value={underwritingForm.coverage_notes}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, coverage_notes: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none mt-2"
                    rows={2}
                    placeholder="Coverage notes..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Liability Rating (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={underwritingForm.liability_rating}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, liability_rating: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <textarea
                    value={underwritingForm.liability_notes}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, liability_notes: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none mt-2"
                    rows={2}
                    placeholder="Liability notes..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Damages Rating (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={underwritingForm.damages_rating}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, damages_rating: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <textarea
                    value={underwritingForm.damages_notes}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, damages_notes: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none mt-2"
                    rows={2}
                    placeholder="Damages notes..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Causation Rating (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={underwritingForm.causation_rating}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, causation_rating: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <textarea
                    value={underwritingForm.causation_notes}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, causation_notes: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none mt-2"
                    rows={2}
                    placeholder="Causation notes..."
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-t border-gray-200 pt-4">Additional Fields</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Liens/Prior Funding
                  </label>
                  <textarea
                    value={underwritingForm.additional_liens}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, additional_liens: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    rows={3}
                    placeholder="Details about additional liens or prior funding..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Overall Score (1-10)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={underwritingForm.overall_score}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, overall_score: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Statute of Limitations
                  </label>
                  <textarea
                    value={underwritingForm.statute_limitations}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, statute_limitations: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    rows={2}
                    placeholder="Statute of limitations information..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    MVA Underwriting Insight
                  </label>
                  <textarea
                    value={underwritingForm.mva_insight}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, mva_insight: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    rows={3}
                    placeholder="MVA underwriting insights..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Disclaimer
                  </label>
                  <textarea
                    value={underwritingForm.disclaimer}
                    onChange={(e) => setUnderwritingForm({ ...underwritingForm, disclaimer: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                    rows={2}
                    placeholder="Disclaimer text..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setShowUnderwritingModal(false)}
                  className="px-6 py-3 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveUnderwriting}
                  className="px-6 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium"
                >
                  Save Evaluation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
