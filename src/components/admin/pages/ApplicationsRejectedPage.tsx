import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  XOctagon, ArrowLeft, FileText, Shield, Briefcase, Link2, Upload, MessageSquare, Send,
  User, Building, Edit2, Search, Filter as FilterIcon, Eye, Download, Trash2
} from 'lucide-react';
import type { ClaimApplication } from '../../../types';
import { supabase } from '../../../lib/supabase';

type DetailTab = 'details' | 'underwriting' | 'applications' | 'liens' | 'documents' | 'messages';

export const ApplicationsRejectedPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [applications, setApplications] = useState<ClaimApplication[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<ClaimApplication | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('details');
  const [loading, setLoading] = useState(true);
  const [editingStatus, setEditingStatus] = useState(false);

  // Filter states
  const [showFilters, setShowFilters] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [createdDateFrom, setCreatedDateFrom] = useState('');
  const [createdDateTo, setCreatedDateTo] = useState('');
  const [accidentDateFrom, setAccidentDateFrom] = useState('');
  const [accidentDateTo, setAccidentDateTo] = useState('');
  const [lawFirmFilter, setLawFirmFilter] = useState('');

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
        .eq('status', 'rejected')
        .order('created_at', { ascending: false});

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
      <div className="flex flex-col h-full">
        <div className="bg-white border-b border-gray-200 px-8 py-6">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => {
                setSelectedApplication(null);
                navigate('/admin/applications/rejected');
              }}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Rejected Applications</span>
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

        <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200/50">
          <nav className="flex gap-8 px-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDetailTab(tab.id)}
                className={`relative flex items-center gap-2 py-4 text-sm font-semibold transition-all ${
                  detailTab === tab.id ? 'text-teal-600' : 'text-gray-600 hover:text-gray-900'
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

        <div className="flex-1 overflow-y-auto bg-gray-50">
          <div className="p-8">
            {detailTab === 'details' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">Requested Amount</h3>
                    <p className="text-3xl font-bold text-gray-900">{formatCurrency(selectedApplication.requested_amount || 0)}</p>
                  </div>
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">Status</h3>
                    <p className="text-2xl font-bold text-red-600">REJECTED</p>
                  </div>
                </div>

                {selectedApplication.rejection_reason && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-red-900 mb-2">Rejection Reason</h3>
                    <p className="text-gray-700">{selectedApplication.rejection_reason}</p>
                  </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-red-600" />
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

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Building className="w-5 h-5 text-red-600" />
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

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-600" />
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

            {detailTab === 'underwriting' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
                <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Underwriting information will appear here</p>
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
    );
  }

  // List View with Filter Sidebar
  return (
    <div className="flex h-full">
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

      <div className="flex-1 overflow-y-auto">
        <div className="p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Rejected Applications</h1>
              <p className="text-gray-600">Applications that were not approved</p>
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
                      onClick={() => navigate(`/admin/applications/rejected/${app.id}`)}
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
                <XOctagon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No rejected applications found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
