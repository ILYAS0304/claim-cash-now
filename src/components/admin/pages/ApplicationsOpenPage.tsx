import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  FolderOpen, ArrowLeft, FileText, Shield, Briefcase, Link2, Upload, MessageSquare, Send,
  User, Building, Edit2, Check, X, Search, Filter as FilterIcon, Star, Eye, Download, Trash2
} from 'lucide-react';
import type { ClaimApplication } from '../../../types';
import { supabase } from '../../../lib/supabase';

type DetailTab = 'details' | 'underwriting' | 'applications' | 'liens' | 'documents' | 'messages';

export const ApplicationsOpenPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [applications, setApplications] = useState<ClaimApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ClaimApplication | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [loading, setLoading] = useState(true);
  const [editingStatus, setEditingStatus] = useState(false);
  const [editingApprovedAmount, setEditingApprovedAmount] = useState(false);
  const [approvedAmountValue, setApprovedAmountValue] = useState('');

  // Filter states
  const [showFilters, setShowFilters] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [createdDateFrom, setCreatedDateFrom] = useState('');
  const [createdDateTo, setCreatedDateTo] = useState('');
  const [accidentDateFrom, setAccidentDateFrom] = useState('');
  const [accidentDateTo, setAccidentDateTo] = useState('');
  const [lawFirmFilter, setLawFirmFilter] = useState('');

  // Underwriting states
  const [underwritingData, setUnderwritingData] = useState<any>(null);
  const [showUnderwritingModal, setShowUnderwritingModal] = useState(false);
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

  // Messages states
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Documents states
  const [documents, setDocuments] = useState<any[]>([]);
  const [uploadingDocument, setUploadingDocument] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (id && applications.length > 0) {
      const app = applications.find(a => a.id === id);
      if (app) {
        setSelectedApplication(app);
        fetchUnderwritingData(app.id);
        fetchMessages(app.id);
        fetchDocuments(app.id);
      }
    }
  }, [id, applications]);

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('claim_applications')
        .select('*')
        .in('status', ['new', 'underwriting'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedApplication) return;

    try {
      const { error } = await supabase
        .from('claim_applications')
        .update({ status: newStatus })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      setSelectedApplication({ ...selectedApplication, status: newStatus as any });
      setEditingStatus(false);
      await fetchApplications();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleApprovedAmountUpdate = async () => {
    if (!selectedApplication || !approvedAmountValue) return;

    try {
      const amount = parseFloat(approvedAmountValue.replace(/[^0-9.]/g, ''));

      const { error } = await supabase
        .from('claim_applications')
        .update({ approved_amount: amount })
        .eq('id', selectedApplication.id);

      if (error) throw error;

      setSelectedApplication({ ...selectedApplication, approved_amount: amount });
      setEditingApprovedAmount(false);
      setApprovedAmountValue('');
      await fetchApplications();
    } catch (error) {
      console.error('Error updating approved amount:', error);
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
      if (data) {
        setUnderwritingData(data);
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
    } catch (error) {
      console.error('Error fetching underwriting data:', error);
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
        disclaimer: underwritingForm.disclaimer,
        updated_at: new Date().toISOString()
      };

      if (underwritingData) {
        const { error } = await supabase
          .from('underwriting_evaluations')
          .update(underwritingPayload)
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
    } catch (error) {
      console.error('Error saving underwriting:', error);
      alert('Failed to save underwriting evaluation');
    }
  };

  const fetchMessages = async (applicationId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('application_id', applicationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!selectedApplication || !newMessage.trim()) return;

    setSendingMessage(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('messages')
        .insert({
          application_id: selectedApplication.id,
          sender_id: user?.id,
          sender_type: 'admin',
          message: newMessage.trim(),
          is_read: false
        });

      if (error) throw error;

      setNewMessage('');
      await fetchMessages(selectedApplication.id);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message');
    } finally {
      setSendingMessage(false);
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
    } catch (error) {
      console.error('Error fetching documents:', error);
    }
  };

  const handleDocumentUpload = async (file: File) => {
    if (!selectedApplication) return;

    setUploadingDocument(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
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
          document_type: 'other',
          file_name: file.name,
          file_url: publicUrl,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: user?.id
        });

      if (dbError) throw dbError;

      await fetchDocuments(selectedApplication.id);
      alert('Document uploaded successfully!');
    } catch (error) {
      console.error('Error uploading document:', error);
      alert('Failed to upload document');
    } finally {
      setUploadingDocument(false);
    }
  };

  const handleDeleteDocument = async (documentId: string, fileUrl: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      const filePath = fileUrl.split('/documents/')[1];

      if (filePath) {
        const { error: storageError } = await supabase.storage
          .from('documents')
          .remove([filePath]);

        if (storageError) console.error('Storage deletion error:', storageError);
      }

      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', documentId);

      if (dbError) throw dbError;

      await fetchDocuments(selectedApplication!.id);
      alert('Document deleted successfully!');
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Failed to delete document');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      new: 'bg-blue-100 text-blue-700',
      underwriting: 'bg-yellow-100 text-yellow-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      funded: 'bg-teal-100 text-teal-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  // Filter applications
  const filteredApplications = applications.filter(app => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        app.full_name?.toLowerCase().includes(query) ||
        app.attorney_firm?.toLowerCase().includes(query) ||
        app.attorney_name?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (statusFilter.length > 0 && !statusFilter.includes(app.status)) {
      return false;
    }

    // Creation date filter
    if (createdDateFrom && new Date(app.created_at) < new Date(createdDateFrom)) {
      return false;
    }
    if (createdDateTo && new Date(app.created_at) > new Date(createdDateTo)) {
      return false;
    }

    // Accident date filter
    if (accidentDateFrom && app.accident_date && new Date(app.accident_date) < new Date(accidentDateFrom)) {
      return false;
    }
    if (accidentDateTo && app.accident_date && new Date(app.accident_date) > new Date(accidentDateTo)) {
      return false;
    }

    // Law firm filter
    if (lawFirmFilter && !app.attorney_firm?.toLowerCase().includes(lawFirmFilter.toLowerCase())) {
      return false;
    }

    return true;
  });

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading applications...</p>
        </div>
      </div>
    );
  }

  // Detail View
  if (selectedApplication) {
    const tabs: { id: DetailTab; label: string; icon: any; count?: number }[] = [
      { id: 'details', label: 'Details', icon: FileText },
      { id: 'underwriting', label: 'Underwriting', icon: Shield },
      { id: 'applications', label: 'Applications', icon: Briefcase, count: 1 },
      { id: 'liens', label: 'Liens', icon: Link2 },
      { id: 'documents', label: 'Documents', icon: Upload, count: documents.length || undefined },
      { id: 'messages', label: 'Messages', icon: MessageSquare, count: messages.filter(m => m.sender_type === 'user' && !m.is_read).length || undefined }
    ];

    return (
      <>
      {/* Detail View */}
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => {
                setSelectedApplication(null);
                navigate('/admin/applications/open');
              }}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Applications</span>
            </button>
            <div className="flex items-center gap-3">
              {editingStatus ? (
                <select
                  value={selectedApplication.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold"
                  autoFocus
                  onBlur={() => setEditingStatus(false)}
                >
                  <option value="new">NEW</option>
                  <option value="underwriting">UNDERWRITING</option>
                  <option value="approved">APPROVED</option>
                  <option value="rejected">REJECTED</option>
                  <option value="funded">FUNDED</option>
                </select>
              ) : (
                <button
                  onClick={() => setEditingStatus(true)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold ${getStatusColor(selectedApplication.status)} flex items-center gap-2`}
                >
                  {selectedApplication.status.toUpperCase()}
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{selectedApplication.full_name}</h1>
            <p className="text-gray-600 mt-1">Case ID: {selectedApplication.id.slice(0, 8)}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50">
          <nav className="flex gap-8 px-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDetailTab(tab.id)}
                className={`relative flex items-center gap-2 py-4 text-sm font-semibold transition-all ${
                  detailTab === tab.id
                    ? 'text-teal-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span>{tab.label}</span>
                {tab.count && (
                  <span className="bg-teal-100 text-teal-700 text-xs px-2 py-0.5 rounded-full font-semibold">
                    {tab.count}
                  </span>
                )}
                {detailTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto bg-gray-50">
          <div className="p-8">
            {/* Details Tab */}
            {detailTab === 'details' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-teal-50 rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">Requested Amount</h3>
                    <p className="text-3xl font-bold text-gray-900">{formatCurrency(selectedApplication.requested_amount || 0)}</p>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-gray-600">Approved Amount</h3>
                      {!editingApprovedAmount && (
                        <button
                          onClick={() => {
                            setEditingApprovedAmount(true);
                            setApprovedAmountValue(selectedApplication.approved_amount?.toString() || '');
                          }}
                          className="text-teal-600 hover:text-teal-700"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {editingApprovedAmount ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={approvedAmountValue}
                          onChange={(e) => setApprovedAmountValue(e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                          placeholder="Enter amount"
                          autoFocus
                        />
                        <button
                          onClick={handleApprovedAmountUpdate}
                          className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingApprovedAmount(false)}
                          className="p-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-3xl font-bold text-gray-900">
                        {formatCurrency(selectedApplication.approved_amount || 0)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Personal Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-teal-600" />
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-500">Full Name</label>
                      <p className="text-gray-900 font-medium">{selectedApplication.full_name}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Date of Birth</label>
                      <p className="text-gray-900">{selectedApplication.date_of_birth ? formatDate(selectedApplication.date_of_birth) : 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Phone</label>
                      <p className="text-gray-900">{selectedApplication.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Email</label>
                      <p className="text-gray-900">{selectedApplication.email || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm text-gray-500">Address</label>
                      <p className="text-gray-900">
                        {selectedApplication.address ?
                          `${selectedApplication.address}, ${selectedApplication.city}, ${selectedApplication.state} ${selectedApplication.zip_code}`
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Attorney Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Building className="w-5 h-5 text-teal-600" />
                    Attorney Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-500">Attorney Name</label>
                      <p className="text-gray-900 font-medium">{selectedApplication.attorney_name || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Law Firm</label>
                      <p className="text-gray-900">{selectedApplication.attorney_firm || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Phone</label>
                      <p className="text-gray-900">{selectedApplication.attorney_phone || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Email</label>
                      <p className="text-gray-900">{selectedApplication.attorney_email || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                {/* Case Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" />
                    Case Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-gray-500">Accident Type</label>
                      <p className="text-gray-900 capitalize">{selectedApplication.accident_type?.replace(/_/g, ' ') || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Accident Date</label>
                      <p className="text-gray-900">{selectedApplication.accident_date ? formatDate(selectedApplication.accident_date) : 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Accident Location</label>
                      <p className="text-gray-900">{selectedApplication.accident_location || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500">Estimated Settlement</label>
                      <p className="text-gray-900">{selectedApplication.estimated_settlement ? formatCurrency(selectedApplication.estimated_settlement) : 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm text-gray-500">Accident Details</label>
                      <p className="text-gray-900">{selectedApplication.accident_details || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm text-gray-500">Injury Description</label>
                      <p className="text-gray-900">{selectedApplication.injury_description || 'N/A'}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm text-gray-500">Medical Treatment</label>
                      <p className="text-gray-900">{selectedApplication.medical_treatment || 'N/A'}</p>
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
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Underwriter Evaluation</h3>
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
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Underwriter Case Summary Analysis</h3>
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
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Additional Legal & Insight Fields</h3>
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

            {detailTab === 'applications' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
                <Briefcase className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Application documents will appear here</p>
              </div>
            )}

            {detailTab === 'liens' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
                <Link2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Lien information will appear here</p>
              </div>
            )}

            {detailTab === 'documents' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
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
                      disabled={uploadingDocument}
                    />
                    <label
                      htmlFor="admin-doc-upload"
                      className={`flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors cursor-pointer ${
                        uploadingDocument ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                      {uploadingDocument ? 'Uploading...' : 'Upload Document'}
                    </label>
                  </div>
                </div>

                {documents.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl">
                    <Upload className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No documents uploaded</p>
                    <p className="text-sm text-gray-400 mt-2">Upload documents for this application</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {documents.map((doc) => (
                      <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-4 hover:border-teal-300 transition-colors">
                        <div className="flex items-start gap-3">
                          <FileText className="w-8 h-8 text-teal-600 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 truncate">{doc.file_name}</h4>
                            <p className="text-sm text-gray-500 mt-1">
                              {doc.document_type?.replace('_', ' ').toUpperCase()}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {formatDate(doc.created_at)}
                            </p>
                            {doc.file_size && (
                              <p className="text-xs text-gray-400">
                                {(doc.file_size / 1024).toFixed(2)} KB
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-3">
                              {doc.file_url && (
                                <a
                                  href={doc.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-sm text-teal-600 hover:text-teal-700 font-medium"
                                >
                                  <Eye className="w-4 h-4" />
                                  View
                                </a>
                              )}
                              {doc.file_url && (
                                <a
                                  href={doc.file_url}
                                  download
                                  className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium"
                                >
                                  <Download className="w-4 h-4" />
                                  Download
                                </a>
                              )}
                              <button
                                onClick={() => handleDeleteDocument(doc.id, doc.file_url)}
                                className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700 font-medium"
                              >
                                <Trash2 className="w-4 h-4" />
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {detailTab === 'messages' && (
              <div className="flex flex-col h-[600px] bg-white rounded-xl shadow-sm border border-gray-100">
                {/* Messages Header */}
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900">Messages</h3>
                  <p className="text-sm text-gray-500">Chat with {selectedApplication.full_name}</p>
                </div>

                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-12">
                      <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">No messages yet</p>
                      <p className="text-sm text-gray-400 mt-2">Start a conversation with the applicant</p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                            msg.sender_type === 'admin'
                              ? 'bg-teal-600 text-white'
                              : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          <p className="text-sm">{msg.message}</p>
                          <p
                            className={`text-xs mt-1 ${
                              msg.sender_type === 'admin' ? 'text-teal-100' : 'text-gray-500'
                            }`}
                          >
                            {new Date(msg.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Message Input */}
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Type a message..."
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      disabled={sendingMessage}
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={sendingMessage || !newMessage.trim()}
                      className="px-6 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      <Send className="w-5 h-5" />
                      Send
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
      </>
    );
  }

  // List View with Filter Sidebar
  return (
    <div className="flex h-full">
      {/* Filter Sidebar */}
      {showFilters && (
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

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Open Applications</h1>
              <p className="text-gray-600">Applications currently under review</p>
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FilterIcon className="w-4 h-4" />
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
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
                  {filteredApplications.map((app) => (
                    <tr
                      key={app.id}
                      className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => navigate(`/admin/applications/open/${app.id}`)}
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
            {filteredApplications.length === 0 && (
              <div className="text-center py-12">
                <FolderOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No open applications found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
