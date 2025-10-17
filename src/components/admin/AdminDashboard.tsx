import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { LogOut, Search, RefreshCw, Eye, MessageSquare, FileText, DollarSign, Users, Building, Gavel, Shield, Activity, ChevronLeft, Send, ChevronDown, BarChart3, TrendingUp, FolderOpen, X, Calendar, User, Upload, CreditCard as Edit, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import type { ClaimApplication } from '../../types';
import { LienModal } from './LienModal';

type MainTab = 'applications' | 'portfolio' | 'reports' | 'analytics' | 'contacts';
type ApplicationsSubTab = 'open' | 'rejected' | 'all';
type ApplicationStatus = 'new' | 'underwriting' | 'approved' | 'rejected' | 'funded';
type DetailTab = 'details' | 'underwriting' | 'applications' | 'liens' | 'documents';

interface FilterState {
  status: ApplicationStatus | 'all';
  dateFrom: string;
  dateTo: string;
  accidentDateFrom: string;
  accidentDateTo: string;
  search: string;
}

export const AdminDashboard: React.FC = () => {
  const { user, signOut } = useAuth();
  const [mainTab, setMainTab] = useState<MainTab>('applications');
  const [applicationsSubTab, setApplicationsSubTab] = useState<ApplicationsSubTab>('open');
  const [applications, setApplications] = useState<ClaimApplication[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<ClaimApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ClaimApplication | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activityFeed, setActivityFeed] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [editingApprovedAmount, setEditingApprovedAmount] = useState(false);
  const [editingBuyout, setEditingBuyout] = useState(false);
  const [tempApprovedAmount, setTempApprovedAmount] = useState('');
  const [tempBuyout, setTempBuyout] = useState('');
  const [showApplicationsDropdown, setShowApplicationsDropdown] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [underwritingData, setUnderwritingData] = useState<any>(null);
  const [liens, setLiens] = useState<any[]>([]);
  const [editingDetails, setEditingDetails] = useState(false);
  const [editedDetails, setEditedDetails] = useState<any>({});
  const [showLienModal, setShowLienModal] = useState(false);
  const [editingLien, setEditingLien] = useState<any>(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);

  const [filters, setFilters] = useState<FilterState>({
    status: 'all',
    dateFrom: '',
    dateTo: '',
    accidentDateFrom: '',
    accidentDateTo: '',
    search: ''
  });

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [applications, filters, applicationsSubTab]);

  useEffect(() => {
    if (selectedApplication) {
      fetchActivityFeed(selectedApplication.id);
      fetchDocuments(selectedApplication.id);
      fetchUnderwritingData(selectedApplication.id);
      fetchLiens(selectedApplication.id);
      setEditedDetails({
        plaintiff_name: selectedApplication.plaintiff_name,
        plaintiff_email: selectedApplication.plaintiff_email,
        plaintiff_phone: selectedApplication.plaintiff_phone,
        plaintiff_address: selectedApplication.plaintiff_address,
        plaintiff_city: selectedApplication.plaintiff_city,
        plaintiff_state: selectedApplication.plaintiff_state,
        plaintiff_zip: selectedApplication.plaintiff_zip,
        attorney_name: selectedApplication.attorney_name,
        attorney_email: selectedApplication.attorney_email,
        attorney_phone: selectedApplication.attorney_phone,
        law_firm: selectedApplication.law_firm,
        case_type: selectedApplication.case_type,
        accident_date: selectedApplication.accident_date,
        accident_location: selectedApplication.accident_location,
        injury_description: selectedApplication.injury_description,
        accident_details: selectedApplication.accident_details,
        medical_treatment: selectedApplication.medical_treatment,
        requested_amount: selectedApplication.requested_amount,
        estimated_settlement: selectedApplication.estimated_settlement,
        funding_purpose: selectedApplication.funding_purpose
      });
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
      setError('');
    } catch (err: any) {
      console.error('Error fetching applications:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityFeed = async (applicationId: string) => {
    try {
      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: false });

      const { data: notifications } = await supabase
        .from('notifications')
        .select('*')
        .eq('related_id', applicationId)
        .order('created_at', { ascending: false });

      const combined = [
        ...(messages || []).map(m => ({ ...m, type: 'message' })),
        ...(notifications || []).map(n => ({ ...n, type: 'notification' }))
      ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      setActivityFeed(combined);
    } catch (err) {
      console.error('Error fetching activity feed:', err);
    }
  };

  const applyFilters = () => {
    let filtered = [...applications];

    if (applicationsSubTab === 'open') {
      filtered = filtered.filter(app => app.status !== 'rejected');
    } else if (applicationsSubTab === 'rejected') {
      filtered = filtered.filter(app => app.status === 'rejected');
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(app =>
        app.case_type?.toLowerCase().includes(searchLower) ||
        app.plaintiff_name?.toLowerCase().includes(searchLower)
      );
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter(app => app.status === filters.status);
    }

    if (filters.dateFrom) {
      filtered = filtered.filter(app =>
        new Date(app.created_at) >= new Date(filters.dateFrom)
      );
    }

    if (filters.dateTo) {
      filtered = filtered.filter(app =>
        new Date(app.created_at) <= new Date(filters.dateTo)
      );
    }

    if (filters.accidentDateFrom) {
      filtered = filtered.filter(app =>
        app.accident_date && new Date(app.accident_date) >= new Date(filters.accidentDateFrom)
      );
    }

    if (filters.accidentDateTo) {
      filtered = filtered.filter(app =>
        app.accident_date && new Date(app.accident_date) <= new Date(filters.accidentDateTo)
      );
    }

    setFilteredApplications(filtered);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedApplication || !user) return;

    try {
      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: newMessage,
        message_type: 'note'
      });

      setNewMessage('');
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const resetFilters = () => {
    setFilters({
      status: 'all',
      dateFrom: '',
      dateTo: '',
      accidentDateFrom: '',
      accidentDateTo: '',
      search: ''
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-green-100 text-green-800';
      case 'underwriting': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-blue-100 text-blue-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'funded': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleStatusChange = async (newStatus: ApplicationStatus) => {
    if (!selectedApplication || !user) return;

    const oldStatus = selectedApplication.status;
    if (oldStatus === newStatus) return;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update({ status: newStatus })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: `Status updated from ${oldStatus.toUpperCase()} to ${newStatus.toUpperCase()}`,
        message_type: 'system'
      });

      setSelectedApplication({ ...selectedApplication, status: newStatus });
      fetchApplications();
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleApprovedAmountSave = async () => {
    if (!selectedApplication || !user) return;

    const newAmount = parseFloat(tempApprovedAmount);
    if (isNaN(newAmount)) return;

    const oldAmount = selectedApplication.approved_amount;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update({ approved_amount: newAmount })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: `Approved amount updated from ${formatCurrency(oldAmount)} to ${formatCurrency(newAmount)}`,
        message_type: 'system'
      });

      setSelectedApplication({ ...selectedApplication, approved_amount: newAmount });
      setEditingApprovedAmount(false);
      fetchApplications();
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error updating approved amount:', err);
    }
  };

  const handleBuyoutSave = async () => {
    if (!selectedApplication || !user) return;

    const newBuyout = parseFloat(tempBuyout);
    if (isNaN(newBuyout)) return;

    const oldBuyout = selectedApplication.buyout_amount || 0;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update({ buyout_amount: newBuyout })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: `Buyout amount ${oldBuyout > 0 ? 'updated from ' + formatCurrency(oldBuyout) + ' to' : 'set to'} ${formatCurrency(newBuyout)}`,
        message_type: 'system'
      });

      setSelectedApplication({ ...selectedApplication, buyout_amount: newBuyout });
      setEditingBuyout(false);
      fetchApplications();
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error updating buyout:', err);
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

  const fetchUnderwritingData = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('underwriting_evaluations')
        .select('*')
        .eq('application_id', applicationId)
        .maybeSingle();

      if (error) throw error;
      setUnderwritingData(data);
    } catch (err) {
      console.error('Error fetching underwriting data:', err);
    }
  };

  const handleUnderwritingUpdate = async (field: string, value: any) => {
    if (!selectedApplication || !user) return;

    try {
      if (!underwritingData) {
        const { data, error } = await supabase
          .from('underwriting_evaluations')
          .insert({
            application_id: selectedApplication.id,
            [field]: value
          })
          .select()
          .single();

        if (error) throw error;
        setUnderwritingData(data);
      } else {
        const { error } = await supabase
          .from('underwriting_evaluations')
          .update({ [field]: value })
          .eq('id', underwritingData.id);

        if (error) throw error;
        setUnderwritingData({ ...underwritingData, [field]: value });
      }

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: `Underwriting ${field.replace('_', ' ')} updated`,
        message_type: 'system'
      });

      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error updating underwriting:', err);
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

  const handleLienSave = async (lienData: any) => {
    if (!selectedApplication || !user) return;

    try {
      if (editingLien?.id) {
        const { error } = await supabase
          .from('liens')
          .update(lienData)
          .eq('id', editingLien.id);

        if (error) {
          console.error('Update error:', error);
          alert(`Failed to update lien: ${error.message}`);
          throw error;
        }

        await supabase.from('messages').insert({
          application_id: selectedApplication.id,
          sender_id: user.id,
          message_text: `Lien ${lienData.lien_id || 'updated'}`,
          message_type: 'system'
        });
      } else {
        console.log('Inserting lien with data:', { ...lienData, claim_id: selectedApplication.id });
        const { data, error } = await supabase
          .from('liens')
          .insert({ ...lienData, claim_id: selectedApplication.id })
          .select();

        if (error) {
          console.error('Insert error:', error);
          alert(`Failed to create lien: ${error.message}`);
          throw error;
        }

        console.log('Lien created successfully:', data);

        await supabase.from('messages').insert({
          application_id: selectedApplication.id,
          sender_id: user.id,
          message_text: `New ${lienData.lien_type} lien added`,
          message_type: 'system'
        });
      }

      fetchLiens(selectedApplication.id);
      fetchActivityFeed(selectedApplication.id);
      setShowLienModal(false);
      setEditingLien(null);
    } catch (err: any) {
      console.error('Error saving lien:', err);
      alert(`Error: ${err.message || 'Failed to save lien'}`);
    }
  };

  const handleDeleteLien = async (lienId: string) => {
    if (!selectedApplication || !user) return;

    try {
      const { error } = await supabase
        .from('liens')
        .delete()
        .eq('id', lienId);

      if (error) throw error;

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: 'Lien deleted',
        message_type: 'system'
      });

      fetchLiens(selectedApplication.id);
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error deleting lien:', err);
    }
  };

  const handleDetailsUpdate = async () => {
    if (!selectedApplication || !user) return;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update(editedDetails)
        .eq('id', selectedApplication.id);

      if (error) throw error;

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: 'Claimant details updated',
        message_type: 'system'
      });

      setSelectedApplication({ ...selectedApplication, ...editedDetails });
      setEditingDetails(false);
      fetchApplications();
      fetchActivityFeed(selectedApplication.id);
    } catch (err) {
      console.error('Error updating details:', err);
    }
  };

  const handleDocumentUpload = async (file: File) => {
    if (!selectedApplication || !user) return;

    try {
      setUploadingDocument(true);

      // Auto-detect document type from filename
      let documentType = 'other';
      const lowerName = file.name.toLowerCase();
      if (lowerName.includes('medical') || lowerName.includes('health') || lowerName.includes('doctor')) {
        documentType = 'medical_records';
      } else if (lowerName.includes('police') || lowerName.includes('accident') || lowerName.includes('report')) {
        documentType = 'police_report';
      } else if (lowerName.includes('contract') || lowerName.includes('agreement')) {
        documentType = 'contract';
      } else if (lowerName.includes('id') || lowerName.includes('identification') || lowerName.includes('license')) {
        documentType = 'identification';
      } else if (lowerName.includes('insurance')) {
        documentType = 'insurance_documents';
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

      await supabase.from('messages').insert({
        application_id: selectedApplication.id,
        sender_id: user.id,
        message_text: `Document uploaded: ${file.name} (${documentType.replace('_', ' ')})`,
        message_type: 'system'
      });

      fetchDocuments(selectedApplication.id);
      fetchActivityFeed(selectedApplication.id);
    } catch (err: any) {
      console.error('Error uploading document:', err);
      alert(`Failed to upload document: ${err.message}`);
    } finally {
      setUploadingDocument(false);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '--';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '--';
    return new Date(date).toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric'
    });
  };

  const renderMainContent = () => {
    if (mainTab === 'applications') {
      if (selectedApplication) {
        return (
          <div className="flex h-[calc(100vh-64px)]">
            <div className="flex-1 flex flex-col">
              <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setSelectedApplication(null)}
                      className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                    >
                      <ChevronLeft className="w-5 h-5" />
                      Back
                    </button>
                    <div className="h-6 w-px bg-gray-300" />
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        {selectedApplication.plaintiff_name || 'No Name Provided'}
                      </h1>
                      <p className="text-sm text-gray-600">
                        Case ID: {selectedApplication.id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedApplication.status)}`}>
                    {selectedApplication.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="bg-white border-b border-gray-200 px-6">
                <div className="flex gap-8">
                  {[
                    { id: 'details', label: 'Details', icon: FileText },
                    { id: 'underwriting', label: 'Underwriting', icon: Shield },
                    { id: 'applications', label: 'Applications', icon: FileText, badge: 1 },
                    { id: 'liens', label: 'Liens', icon: DollarSign },
                    { id: 'documents', label: 'Documents', icon: FileText, badge: documents.length || undefined }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setDetailTab(tab.id as DetailTab)}
                      className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors relative ${
                        detailTab === tab.id
                          ? 'border-blue-600 text-blue-600'
                          : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                      {tab.badge && (
                        <span className="ml-1 px-1.5 py-0.5 bg-green-500 text-white text-xs rounded-full">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-auto p-6">
                {detailTab === 'details' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <FileText className="w-5 h-5" />
                          Case Information
                        </h3>
                        <button
                          onClick={() => setEditingDetails(!editingDetails)}
                          className="text-green-600 hover:text-green-700 flex items-center gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          {editingDetails ? 'Cancel' : 'Edit'}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Case Type</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.case_type || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, case_type: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.case_type || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Status</label>
                          <p className="font-medium capitalize">{selectedApplication.status.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Created Date</label>
                          <p className="font-medium">{formatDate(selectedApplication.created_at)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Accident Details
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Accident Date</label>
                          {editingDetails ? (
                            <input
                              type="date"
                              value={editedDetails.accident_date || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, accident_date: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{formatDate(selectedApplication.accident_date)}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Accident Location</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.accident_location || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, accident_location: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.accident_location || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Injury Type</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.injury_description || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, injury_description: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.injury_description || '--'}</p>
                          )}
                        </div>
                        <div className="col-span-3">
                          <label className="text-sm text-gray-600 block mb-1">Accident Details</label>
                          {editingDetails ? (
                            <textarea
                              value={editedDetails.accident_details || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, accident_details: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                              rows={2}
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.accident_details || '--'}</p>
                          )}
                        </div>
                        <div className="col-span-3">
                          <label className="text-sm text-gray-600 block mb-1">Medical Treatment</label>
                          {editingDetails ? (
                            <textarea
                              value={editedDetails.medical_treatment || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, medical_treatment: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                              rows={2}
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.medical_treatment || '--'}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <DollarSign className="w-5 h-5" />
                        Financial Information
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Requested Amount</label>
                          {editingDetails ? (
                            <input
                              type="number"
                              value={editedDetails.requested_amount || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, requested_amount: parseFloat(e.target.value) })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium text-lg">{formatCurrency(selectedApplication.requested_amount)}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Approved Amount</label>
                          <p className="font-medium text-lg">{formatCurrency(selectedApplication.approved_amount)}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Estimated Settlement</label>
                          {editingDetails ? (
                            <input
                              type="number"
                              value={editedDetails.estimated_settlement || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, estimated_settlement: parseFloat(e.target.value) })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium text-lg">{formatCurrency(selectedApplication.estimated_settlement)}</p>
                          )}
                        </div>
                        <div className="col-span-3">
                          <label className="text-sm text-gray-600 block mb-1">Funding Purpose</label>
                          {editingDetails ? (
                            <textarea
                              value={editedDetails.funding_purpose || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, funding_purpose: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                              rows={2}
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.funding_purpose || '--'}</p>
                          )}
                        </div>
                      </div>
                      {editingDetails && (
                        <div className="mt-4 flex justify-end">
                          <button
                            onClick={handleDetailsUpdate}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                          >
                            Save Changes
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <User className="w-5 h-5" />
                          Plaintiff Information
                        </h3>
                        <button
                          onClick={() => setEditingDetails(!editingDetails)}
                          className="text-green-600 hover:text-green-700 flex items-center gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          {editingDetails ? 'Cancel' : 'Edit'}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Full Name</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.plaintiff_name || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_name: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_name || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Email</label>
                          {editingDetails ? (
                            <input
                              type="email"
                              value={editedDetails.plaintiff_email || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_email: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_email || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Phone</label>
                          {editingDetails ? (
                            <input
                              type="tel"
                              value={editedDetails.plaintiff_phone || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_phone: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_phone || '--'}</p>
                          )}
                        </div>
                        <div className="col-span-3">
                          <label className="text-sm text-gray-600 block mb-1">Address</label>
                          {editingDetails ? (
                            <div className="grid grid-cols-4 gap-4">
                              <input
                                type="text"
                                placeholder="Street Address"
                                value={editedDetails.plaintiff_address || ''}
                                onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_address: e.target.value })}
                                className="col-span-4 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                              />
                              <input
                                type="text"
                                placeholder="City"
                                value={editedDetails.plaintiff_city || ''}
                                onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_city: e.target.value })}
                                className="col-span-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                              />
                              <input
                                type="text"
                                placeholder="State"
                                value={editedDetails.plaintiff_state || ''}
                                onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_state: e.target.value })}
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                              />
                              <input
                                type="text"
                                placeholder="ZIP"
                                value={editedDetails.plaintiff_zip || ''}
                                onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_zip: e.target.value })}
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                              />
                            </div>
                          ) : (
                            <p className="font-medium">
                              {[
                                selectedApplication.plaintiff_address,
                                selectedApplication.plaintiff_city,
                                selectedApplication.plaintiff_state,
                                selectedApplication.plaintiff_zip
                              ].filter(Boolean).join(', ') || '--'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Building className="w-5 h-5" />
                        Attorney Information
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Attorney Name</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.attorney_name || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, attorney_name: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.attorney_name || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Law Firm</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.law_firm || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, law_firm: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.law_firm || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Attorney Email</label>
                          {editingDetails ? (
                            <input
                              type="email"
                              value={editedDetails.attorney_email || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, attorney_email: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.attorney_email || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Attorney Phone</label>
                          {editingDetails ? (
                            <input
                              type="tel"
                              value={editedDetails.attorney_phone || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, attorney_phone: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.attorney_phone || '--'}</p>
                          )}
                        </div>
                      </div>
                      {editingDetails && (
                        <div className="mt-4 flex justify-end">
                          <button
                            onClick={handleDetailsUpdate}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                          >
                            Save Changes
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {detailTab === 'underwriting' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold">UNDERWRITER EVALUATION</h3>
                        <button className="text-green-600 hover:text-green-700">
                          <User className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">UNDERWRITER SUMMARY</label>
                          <textarea
                            value={underwritingData?.summary || ''}
                            onChange={(e) => handleUnderwritingUpdate('summary', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                            rows={2}
                            placeholder="Enter underwriter summary..."
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="text-sm text-gray-500 font-medium block mb-2">PROJECTED GROSS SETTLEMENT VALUE</label>
                            <input
                              type="number"
                              value={underwritingData?.projected_settlement || ''}
                              onChange={(e) => handleUnderwritingUpdate('projected_settlement', parseFloat(e.target.value))}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                              placeholder="$0.00"
                            />
                          </div>
                          <div>
                            <label className="text-sm text-gray-500 font-medium block mb-2">EXPECTED SETTLEMENT DATE</label>
                            <input
                              type="date"
                              value={underwritingData?.expected_settlement_date || ''}
                              onChange={(e) => handleUnderwritingUpdate('expected_settlement_date', e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold">UNDERWRITER CASE SUMMARY ANALYSIS</h3>
                        <button className="text-green-600 hover:text-green-700">
                          <User className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">COVERAGE/LIMITS</label>
                          <div className="flex items-center gap-4 mb-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => handleUnderwritingUpdate('coverage_rating', star)}
                                className={`text-2xl ${
                                  star <= (underwritingData?.coverage_rating || 0)
                                    ? 'text-green-500'
                                    : 'text-gray-300'
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={underwritingData?.coverage_notes || ''}
                            onChange={(e) => handleUnderwritingUpdate('coverage_notes', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Enter coverage notes..."
                          />
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">LIABILITY</label>
                          <div className="flex items-center gap-4 mb-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => handleUnderwritingUpdate('liability_rating', star)}
                                className={`text-2xl ${
                                  star <= (underwritingData?.liability_rating || 0)
                                    ? 'text-green-500'
                                    : 'text-gray-300'
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={underwritingData?.liability_notes || ''}
                            onChange={(e) => handleUnderwritingUpdate('liability_notes', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Enter liability notes..."
                          />
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">DAMAGES/INJURIES</label>
                          <div className="flex items-center gap-4 mb-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => handleUnderwritingUpdate('damages_rating', star)}
                                className={`text-2xl ${
                                  star <= (underwritingData?.damages_rating || 0)
                                    ? 'text-green-500'
                                    : 'text-gray-300'
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={underwritingData?.damages_notes || ''}
                            onChange={(e) => handleUnderwritingUpdate('damages_notes', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Enter damages notes..."
                          />
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">CAUSATION/RECORDS</label>
                          <div className="flex items-center gap-4 mb-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                onClick={() => handleUnderwritingUpdate('causation_rating', star)}
                                className={`text-2xl ${
                                  star <= (underwritingData?.causation_rating || 0)
                                    ? 'text-green-500'
                                    : 'text-gray-300'
                                }`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={underwritingData?.causation_notes || ''}
                            onChange={(e) => handleUnderwritingUpdate('causation_notes', e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            placeholder="Enter causation notes..."
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'applications' && (
                  <div className="space-y-6">

                    <div className="bg-white rounded-lg shadow">
                      <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center gap-3 mb-6">
                          <User className="w-5 h-5 text-gray-600" />
                          <h3 className="text-lg font-semibold">PLAINTIFF FUNDING</h3>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-6">
                          <div>
                            <label className="text-sm text-gray-500 block mb-1">REQUESTED AMT</label>
                            <p className="text-xl font-semibold">{formatCurrency(selectedApplication.requested_amount)}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500 block mb-1">BUYOUT</label>
                            {editingBuyout ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  value={tempBuyout}
                                  onChange={(e) => setTempBuyout(e.target.value)}
                                  onBlur={handleBuyoutSave}
                                  onKeyDown={(e) => e.key === 'Enter' && handleBuyoutSave()}
                                  className="px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-lg w-40"
                                  autoFocus
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <p className="text-xl font-semibold">
                                  {selectedApplication.buyout_amount ? formatCurrency(selectedApplication.buyout_amount) : '$0.00'}
                                </p>
                                <button
                                  onClick={() => {
                                    setTempBuyout(selectedApplication.buyout_amount?.toString() || '0');
                                    setEditingBuyout(true);
                                  }}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  <User className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="text-sm text-gray-500 block mb-1">APPROVED AMT</label>
                          {editingApprovedAmount ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                value={tempApprovedAmount}
                                onChange={(e) => setTempApprovedAmount(e.target.value)}
                                onBlur={handleApprovedAmountSave}
                                onKeyDown={(e) => e.key === 'Enter' && handleApprovedAmountSave()}
                                className="px-3 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-lg w-40"
                                autoFocus
                              />
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <p className="text-lg">{selectedApplication.approved_amount ? formatCurrency(selectedApplication.approved_amount) : '--'}</p>
                              <button
                                onClick={() => {
                                  setTempApprovedAmount(selectedApplication.approved_amount?.toString() || '');
                                  setEditingApprovedAmount(true);
                                }}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <User className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-6">
                        <div className="relative">
                          <select
                            value={selectedApplication.status}
                            onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-green-600 font-medium appearance-none focus:outline-none focus:ring-2 focus:ring-green-500 capitalize"
                          >
                            <option value="new">NEW</option>
                            <option value="underwriting">UNDERWRITING</option>
                            <option value="approved">APPROVED</option>
                            <option value="funded">FUNDED</option>
                            <option value="rejected">REJECTED</option>
                          </select>
                          <ChevronDown className="absolute right-3 top-3 w-5 h-5 text-gray-400 pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'liens' && (
                  <div className="bg-white rounded-lg shadow">
                    <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">PLAINTIFF FUNDING LIENS - OPEN</h3>
                        <p className="text-sm text-gray-600 mt-1">{liens.filter(l => l.status === 'open').length} open lien(s)</p>
                      </div>
                      <button
                        onClick={() => {
                          setEditingLien(null);
                          setShowLienModal(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        <Plus className="w-4 h-4" />
                        NEW MEDICAL LIEN
                      </button>
                    </div>

                    {liens.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-gray-600">No liens added yet</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-green-50 border-b border-gray-200">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lien ID</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agreement</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Interest Starts</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Lien Amount</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Principal</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Current Balance</th>
                              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="bg-green-100 font-semibold">
                              <td className="px-6 py-3" colSpan={3}>TOTAL ({liens.filter(l => l.status === 'open').length})</td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.lien_amount) || 0), 0))}
                              </td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.total_principal) || 0), 0))}
                              </td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.current_balance) || 0), 0))}
                              </td>
                              <td></td>
                            </tr>
                            {liens.filter(l => l.status === 'open').map((lien) => (
                              <tr key={lien.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <button
                                    onClick={() => {
                                      setEditingLien(lien);
                                      setShowLienModal(true);
                                    }}
                                    className="text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                                  >
                                    <Eye className="w-4 h-4" />
                                    VIEW
                                  </button>
                                  <div className="text-sm text-gray-600">{lien.lien_id || '--'}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  {formatDate(lien.agreement_date)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  {formatDate(lien.interest_starts)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.lien_amount)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.total_principal)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.current_balance)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                  <button
                                    onClick={() => {
                                      if (confirm('Delete this lien?')) {
                                        handleDeleteLien(lien.id);
                                      }
                                    }}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'documents' && (
                  <div className="bg-white rounded-lg shadow">
                    <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">Documents</h3>
                        <p className="text-sm text-gray-600 mt-1">{documents.length} document(s)</p>
                      </div>
                      <label className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingDocument ? 'Uploading...' : 'Upload Document'}
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleDocumentUpload(file);
                            }
                            e.target.value = '';
                          }}
                          disabled={uploadingDocument}
                        />
                      </label>
                    </div>
                    {documents.length === 0 ? (
                      <div className="p-8 text-center">
                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600">No documents uploaded yet</p>
                        <p className="text-sm text-gray-500 mt-1">Upload documents to get started</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200">
                        {documents.map((doc) => (
                          <div key={doc.id} className="p-6 hover:bg-gray-50">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-gray-400" />
                                <div>
                                  <p className="font-medium text-gray-900">{doc.file_name}</p>
                                  <p className="text-sm text-gray-500">
                                    {doc.document_type.replace('_', ' ').toUpperCase()} •
                                    {new Date(doc.created_at).toLocaleDateString()} •
                                    {(doc.file_size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                              </div>
                              <a
                                href={doc.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-green-600 hover:text-green-700"
                              >
                                <Eye className="w-5 h-5" />
                              </a>
                            </div>
                            {doc.notes && (
                              <p className="mt-2 text-sm text-gray-600 ml-8">{doc.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>

            <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Feed</h3>
              </div>

              <div className="flex-1 overflow-auto p-4 space-y-4">
                {activityFeed.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">No activity yet</p>
                ) : (
                  activityFeed.map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        {item.type === 'message' ? (
                          <MessageSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Activity className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          {item.type === 'message' ? item.message_text : item.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Add case note..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleSendMessage}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="flex h-[calc(100vh-64px)]">
          <div className="w-64 bg-white border-r border-gray-200 p-4 overflow-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-semibold text-gray-900">Filters</h3>
              <button
                onClick={resetFilters}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Reset
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    placeholder="Search..."
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All</option>
                  <option value="new">New</option>
                  <option value="underwriting">Underwriting</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="funded">Funded</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Submitted</label>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                />
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Accident Date</label>
                <input
                  type="date"
                  value={filters.accidentDateFrom}
                  onChange={(e) => setFilters({ ...filters, accidentDateFrom: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                />
                <input
                  type="date"
                  value={filters.accidentDateTo}
                  onChange={(e) => setFilters({ ...filters, accidentDateTo: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <div className="bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 capitalize">
                    {applicationsSubTab === 'open' ? 'Open Applications' : applicationsSubTab === 'rejected' ? 'Rejected Applications' : 'All Applications'}
                  </h1>
                  <p className="text-sm text-gray-600 mt-1">
                    {filteredApplications.length} application{filteredApplications.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <button
                  onClick={fetchApplications}
                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Loading applications...</div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-red-600">Error: {error}</div>
                </div>
              ) : filteredApplications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64">
                  <FileText className="w-16 h-16 text-gray-300 mb-4" />
                  <p className="text-gray-600 text-lg">No applications found</p>
                  <p className="text-gray-500 text-sm">Try adjusting your filters</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plaintiff</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Approved</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Law Firm</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredApplications.map((app) => (
                      <tr
                        key={app.id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => setSelectedApplication(app)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{app.plaintiff_name || 'No Name Provided'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {formatDate(app.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {app.case_type || '--'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(app.requested_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(app.approved_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                            {app.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {app.law_firm || '--'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedApplication(app);
                            }}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (mainTab === 'portfolio') {
      const fundedApplications = applications.filter(app => app.status === 'funded');

      if (selectedApplication) {
        return (
          <div className="flex h-[calc(100vh-64px)]">
            <div className="flex-1 flex flex-col">
              <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setSelectedApplication(null)}
                      className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                    >
                      <ChevronLeft className="w-5 h-5" />
                      Back to Portfolio
                    </button>
                    <div className="h-6 w-px bg-gray-300" />
                    <div>
                      <h1 className="text-2xl font-bold text-gray-900">
                        {selectedApplication.plaintiff_name || 'No Name Provided'}
                      </h1>
                      <p className="text-sm text-gray-600">
                        Case ID: {selectedApplication.id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedApplication.status)}`}>
                    {selectedApplication.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="bg-white border-b border-gray-200 px-6">
                <div className="flex gap-8">
                  {[
                    { id: 'details', label: 'Details', icon: FileText },
                    { id: 'underwriting', label: 'Underwriting', icon: Shield },
                    { id: 'applications', label: 'Applications', icon: FileText, badge: 1 },
                    { id: 'liens', label: 'Liens', icon: DollarSign },
                    { id: 'documents', label: 'Documents', icon: FileText, badge: documents.length || undefined }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setDetailTab(tab.id as DetailTab)}
                      className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors relative ${
                        detailTab === tab.id
                          ? 'border-green-600 text-green-600'
                          : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                      {tab.badge && (
                        <span className="ml-1 px-1.5 py-0.5 bg-green-500 text-white text-xs rounded-full">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-auto p-6">
                {detailTab === 'details' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        Case Information
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Case Type</label>
                          <p className="font-medium">{selectedApplication.case_type || '--'}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Status</label>
                          <p className="font-medium capitalize">{selectedApplication.status.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Funded Date</label>
                          <p className="font-medium">{formatDate(selectedApplication.funding_date || selectedApplication.created_at)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <DollarSign className="w-5 h-5" />
                        Financial Information
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Requested Amount</label>
                          <p className="font-medium text-lg">{formatCurrency(selectedApplication.requested_amount)}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Approved Amount</label>
                          <p className="font-medium text-lg">{formatCurrency(selectedApplication.approved_amount)}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Funded Amount</label>
                          <p className="font-medium text-lg text-green-600">{formatCurrency(selectedApplication.funded_amount || selectedApplication.approved_amount)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                          <User className="w-5 h-5" />
                          Plaintiff Information
                        </h3>
                        <button
                          onClick={() => setEditingDetails(!editingDetails)}
                          className="text-green-600 hover:text-green-700 flex items-center gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          {editingDetails ? 'Cancel' : 'Edit'}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Full Name</label>
                          {editingDetails ? (
                            <input
                              type="text"
                              value={editedDetails.plaintiff_name || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_name: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_name || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Email</label>
                          {editingDetails ? (
                            <input
                              type="email"
                              value={editedDetails.plaintiff_email || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_email: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_email || '--'}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Phone</label>
                          {editingDetails ? (
                            <input
                              type="tel"
                              value={editedDetails.plaintiff_phone || ''}
                              onChange={(e) => setEditedDetails({ ...editedDetails, plaintiff_phone: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                            />
                          ) : (
                            <p className="font-medium">{selectedApplication.plaintiff_phone || '--'}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Building className="w-5 h-5" />
                        Attorney Information
                      </h3>
                      <div className="grid grid-cols-3 gap-6">
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Attorney Name</label>
                          <p className="font-medium">{selectedApplication.attorney_name || '--'}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Law Firm</label>
                          <p className="font-medium">{selectedApplication.law_firm || '--'}</p>
                        </div>
                        <div>
                          <label className="text-sm text-gray-600 block mb-1">Attorney Email</label>
                          <p className="font-medium">{selectedApplication.attorney_email || '--'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'underwriting' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold">UNDERWRITER EVALUATION</h3>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="text-sm text-gray-500 font-medium block mb-2">UNDERWRITER SUMMARY</label>
                          <p className="text-gray-900">{underwritingData?.summary || 'No summary available'}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="text-sm text-gray-500 font-medium block mb-2">PROJECTED GROSS SETTLEMENT VALUE</label>
                            <p className="text-lg font-semibold">{underwritingData?.projected_settlement ? formatCurrency(underwritingData.projected_settlement) : '--'}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500 font-medium block mb-2">EXPECTED SETTLEMENT DATE</label>
                            <p className="text-lg font-semibold">{underwritingData?.expected_settlement_date ? formatDate(underwritingData.expected_settlement_date) : '--'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold mb-6">UNDERWRITER CASE SUMMARY ANALYSIS</h3>
                      <div className="space-y-6">
                        {[
                          { label: 'COVERAGE/LIMITS', rating: underwritingData?.coverage_rating, notes: underwritingData?.coverage_notes },
                          { label: 'LIABILITY', rating: underwritingData?.liability_rating, notes: underwritingData?.liability_notes },
                          { label: 'DAMAGES/INJURIES', rating: underwritingData?.damages_rating, notes: underwritingData?.damages_notes },
                          { label: 'CAUSATION/RECORDS', rating: underwritingData?.causation_rating, notes: underwritingData?.causation_notes }
                        ].map((item) => (
                          <div key={item.label}>
                            <label className="text-sm text-gray-500 font-medium block mb-2">{item.label}</label>
                            <div className="flex items-center gap-4 mb-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`text-2xl ${
                                    star <= (item.rating || 0)
                                      ? 'text-green-500'
                                      : 'text-gray-300'
                                  }`}
                                >
                                  ★
                                </span>
                              ))}
                            </div>
                            <p className="text-gray-900">{item.notes || '--'}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'applications' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-lg shadow">
                      <div className="flex items-center gap-3 mb-6 p-6">
                        <User className="w-5 h-5 text-gray-600" />
                        <h3 className="text-lg font-semibold">PLAINTIFF FUNDING</h3>
                      </div>

                      <div className="px-6 pb-6">
                        <div className="grid grid-cols-2 gap-8 mb-6">
                          <div>
                            <label className="text-sm text-gray-500 block mb-1">REQUESTED AMT</label>
                            <p className="text-xl font-semibold">{formatCurrency(selectedApplication.requested_amount)}</p>
                          </div>
                          <div>
                            <label className="text-sm text-gray-500 block mb-1">FUNDED AMT</label>
                            <p className="text-xl font-semibold text-green-600">{formatCurrency(selectedApplication.funded_amount || selectedApplication.approved_amount)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 bg-green-50 border-t border-green-100">
                        <div className="flex items-center justify-center gap-2 text-green-700 font-medium">
                          <span className="text-2xl">✓</span>
                          <span>FUNDED</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {detailTab === 'liens' && (
                  <div className="bg-white rounded-lg shadow">
                    <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">PLAINTIFF FUNDING LIENS - OPEN</h3>
                        <p className="text-sm text-gray-600 mt-1">{liens.filter(l => l.status === 'open').length} open lien(s)</p>
                      </div>
                      <button
                        onClick={() => {
                          setEditingLien(null);
                          setShowLienModal(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        <Plus className="w-4 h-4" />
                        NEW MEDICAL LIEN
                      </button>
                    </div>

                    {liens.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-gray-600">No liens added yet</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-green-50 border-b border-gray-200">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lien ID</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agreement</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Interest Starts</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Lien Amount</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Principal</th>
                              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Current Balance</th>
                              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="bg-green-100 font-semibold">
                              <td className="px-6 py-3" colSpan={3}>TOTAL ({liens.filter(l => l.status === 'open').length})</td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.lien_amount) || 0), 0))}
                              </td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.total_principal) || 0), 0))}
                              </td>
                              <td className="px-6 py-3 text-right">
                                {formatCurrency(liens.filter(l => l.status === 'open').reduce((sum, l) => sum + (parseFloat(l.current_balance) || 0), 0))}
                              </td>
                              <td></td>
                            </tr>
                            {liens.filter(l => l.status === 'open').map((lien) => (
                              <tr key={lien.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <button
                                    onClick={() => {
                                      setEditingLien(lien);
                                      setShowLienModal(true);
                                    }}
                                    className="text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                                  >
                                    <Eye className="w-4 h-4" />
                                    VIEW
                                  </button>
                                  <div className="text-sm text-gray-600">{lien.lien_id || '--'}</div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  {formatDate(lien.agreement_date)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                  {formatDate(lien.interest_starts)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.lien_amount)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.total_principal)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-900">
                                  {formatCurrency(lien.current_balance)}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                  <button
                                    onClick={() => {
                                      if (confirm('Delete this lien?')) {
                                        handleDeleteLien(lien.id);
                                      }
                                    }}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'documents' && (
                  <div className="bg-white rounded-lg shadow">
                    <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">Documents</h3>
                        <p className="text-sm text-gray-600 mt-1">{documents.length} document(s)</p>
                      </div>
                      <label className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {uploadingDocument ? 'Uploading...' : 'Upload Document'}
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleDocumentUpload(file);
                            }
                            e.target.value = '';
                          }}
                          disabled={uploadingDocument}
                        />
                      </label>
                    </div>
                    {documents.length === 0 ? (
                      <div className="p-8 text-center">
                        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-600">No documents uploaded yet</p>
                        <p className="text-sm text-gray-500 mt-1">Upload documents to get started</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200">
                        {documents.map((doc) => (
                          <div key={doc.id} className="p-6 hover:bg-gray-50">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-gray-400" />
                                <div>
                                  <p className="font-medium text-gray-900">{doc.file_name}</p>
                                  <p className="text-sm text-gray-500">
                                    {doc.document_type.replace('_', ' ').toUpperCase()} •
                                    {new Date(doc.created_at).toLocaleDateString()} •
                                    {(doc.file_size / 1024).toFixed(1)} KB
                                  </p>
                                </div>
                              </div>
                              <a
                                href={doc.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-green-600 hover:text-green-700"
                              >
                                <Eye className="w-5 h-5" />
                              </a>
                            </div>
                            {doc.notes && (
                              <p className="mt-2 text-sm text-gray-600 ml-8">{doc.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>

            <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Feed</h3>
              </div>

              <div className="flex-1 overflow-auto p-4 space-y-4">
                {activityFeed.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">No activity yet</p>
                ) : (
                  activityFeed.map((item, index) => (
                    <div key={index} className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        {item.type === 'message' ? (
                          <MessageSquare className="w-4 h-4 text-green-600" />
                        ) : (
                          <Activity className="w-4 h-4 text-green-600" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          {item.message_text || item.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(item.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-gray-200">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Add a note..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-green-500"
                  rows={3}
                />
                <button
                  onClick={handleSendMessage}
                  className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  <Send className="w-4 h-4" />
                  Send Note
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="h-[calc(100vh-64px)] flex flex-col">
          <div className="bg-white border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Portfolio</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {fundedApplications.length} funded case{fundedApplications.length !== 1 ? 's' : ''}
                </p>
              </div>
              <button
                onClick={fetchApplications}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-gray-500">Loading portfolio...</div>
              </div>
            ) : fundedApplications.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64">
                <FolderOpen className="w-16 h-16 text-gray-300 mb-4" />
                <p className="text-gray-600 text-lg">No funded cases yet</p>
                <p className="text-gray-500 text-sm">Funded applications will appear here</p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plaintiff</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Funded Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Case Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Funded Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Est. Settlement</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Law Firm</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {fundedApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => setSelectedApplication(app)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{app.plaintiff_name || 'No Name Provided'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(app.funding_date || app.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {app.case_type || '--'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                        {formatCurrency(app.funded_amount || app.approved_amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(app.estimated_settlement)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {app.law_firm || '--'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedApplication(app);
                          }}
                          className="text-green-600 hover:text-green-700 font-medium"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          {mainTab.charAt(0).toUpperCase() + mainTab.slice(1)}
        </h2>
        <p className="text-gray-600">Content for {mainTab} will be displayed here.</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-800 text-white h-16">
        <div className="px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">CC</span>
              </div>
              <span className="font-semibold text-lg tracking-wide">ClaimCashNow</span>
            </div>

            <nav className="flex items-center gap-1">
              <div className="relative">
                <button
                  onClick={() => setShowApplicationsDropdown(!showApplicationsDropdown)}
                  className={`px-4 py-2 rounded hover:bg-gray-700 flex items-center gap-1 ${
                    mainTab === 'applications' ? 'bg-gray-700' : ''
                  }`}
                >
                  Applications
                  <ChevronDown className="w-4 h-4" />
                </button>
                {showApplicationsDropdown && (
                  <div className="absolute top-full left-0 mt-1 bg-white text-gray-900 rounded-lg shadow-lg py-2 w-48 z-50">
                    <button
                      onClick={() => {
                        setMainTab('applications');
                        setApplicationsSubTab('open');
                        setShowApplicationsDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100"
                    >
                      Open Applications
                    </button>
                    <button
                      onClick={() => {
                        setMainTab('applications');
                        setApplicationsSubTab('rejected');
                        setShowApplicationsDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100"
                    >
                      Rejected Applications
                    </button>
                    <button
                      onClick={() => {
                        setMainTab('applications');
                        setApplicationsSubTab('all');
                        setShowApplicationsDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-gray-100"
                    >
                      All Applications
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setMainTab('portfolio')}
                className={`px-4 py-2 rounded hover:bg-gray-700 ${
                  mainTab === 'portfolio' ? 'bg-gray-700' : ''
                }`}
              >
                Portfolio
              </button>

              <button
                onClick={() => setMainTab('reports')}
                className={`px-4 py-2 rounded hover:bg-gray-700 ${
                  mainTab === 'reports' ? 'bg-gray-700' : ''
                }`}
              >
                Reports
              </button>

              <button
                onClick={() => setMainTab('analytics')}
                className={`px-4 py-2 rounded hover:bg-gray-700 ${
                  mainTab === 'analytics' ? 'bg-gray-700' : ''
                }`}
              >
                Analytics
              </button>

              <button
                onClick={() => setMainTab('contacts')}
                className={`px-4 py-2 rounded hover:bg-gray-700 ${
                  mainTab === 'contacts' ? 'bg-gray-700' : ''
                }`}
              >
                Contacts
              </button>
            </nav>
          </div>

          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 hover:bg-gray-700 rounded"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </header>

      {renderMainContent()}

      {showLienModal && (
        <LienModal
          lien={editingLien}
          onSave={handleLienSave}
          onClose={() => {
            setShowLienModal(false);
            setEditingLien(null);
          }}
        />
      )}
    </div>
  );
};
