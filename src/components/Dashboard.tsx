import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { 
  LogOut, DollarSign, FileText, Clock, CheckCircle, User, CreditCard, 
  MessageSquare, Upload, Bell, Plus, Eye, Calendar, TrendingUp, 
  ArrowRight, Send, Filter, Search
} from 'lucide-react';
import { 
  claimService, documentService, messageService, bankingService, 
  notificationService 
} from '../lib/database';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { ClaimApplication, Document, Message, BankingDetails, Notification } from '../types';

type TabType = 'overview' | 'applications' | 'documents' | 'messages' | 'details' | 'profile';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [claims, setClaims] = useState<ClaimApplication[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [bankingDetails, setBankingDetails] = useState<BankingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedClaimId, setSelectedClaimId] = useState<string>('');
  const [error, setError] = useState<string>('');

  // Form states
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    dateOfBirth: ''
  });

  const [bankingForm, setBankingForm] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    routingNumber: '',
    accountType: 'checking' as 'checking' | 'savings'
  });

  const [messageText, setMessageText] = useState('');

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  useEffect(() => {
    // Auto-select most recent claim when claims are loaded
    if (claims.length > 0 && !selectedClaimId) {
      setSelectedClaimId(claims[0].id);
    }
  }, [claims, selectedClaimId]);

  useEffect(() => {
    // Load application-specific data when claim is selected
    if (selectedClaimId) {
      loadApplicationData(selectedClaimId);
    }
  }, [selectedClaimId]);

  const loadDashboardData = async () => {
    if (!user) return;

    if (!isSupabaseConfigured) {
      setError('Database not configured. Please set up Supabase credentials.');
      setLoading(false);
      return;
    }

    if (!supabase) {
      setError('Database connection not available.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      
      // Load user's claims
      const userClaims = await claimService.getClaimsByUser(user.id);
      setClaims(userClaims);

      // Load notifications
      const userNotifications = await notificationService.getNotifications(user.id);
      setNotifications(userNotifications);

      // Load banking details
      const banking = await bankingService.getBankingDetails(user.id);
      setBankingDetails(banking);
      if (banking) {
        setBankingForm({
          accountHolderName: banking.account_holder_name,
          bankName: banking.bank_name,
          accountNumber: banking.account_number,
          routingNumber: banking.routing_number,
          accountType: banking.account_type
        });
      }

      // Set profile data from latest claim or user data
      if (userClaims.length > 0) {
        const latestClaim = userClaims[0];
        setProfileData({
          fullName: latestClaim.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '',
          email: latestClaim.email || user.email || '',
          phone: latestClaim.phone || user.user_metadata?.phone || '',
          address: latestClaim.address || '',
          city: latestClaim.city || '',
          state: latestClaim.state || '',
          zipCode: latestClaim.zip_code || '',
          dateOfBirth: latestClaim.date_of_birth || ''
        });
      } else {
        // No claims yet, use user metadata
        setProfileData({
          fullName: user.user_metadata?.full_name || user.user_metadata?.name || '',
          email: user.email || '',
          phone: user.user_metadata?.phone || '',
          address: '',
          city: '',
          state: '',
          zipCode: '',
          dateOfBirth: ''
        });
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadApplicationData = async (claimId: string) => {
    try {
      // Load documents for selected claim
      const claimDocs = await documentService.getDocumentsByApplication(claimId);
      setDocuments(claimDocs);

      // Load messages for selected claim
      const claimMessages = await messageService.getMessagesByApplication(claimId);
      setMessages(claimMessages);
    } catch (error) {
      console.error('Error loading application data:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.log('Sign out completed');
    }
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !selectedClaimId || !user) return;

    try {
      const claim = claims.find(c => c.id === selectedClaimId);
      if (!claim) {
        alert('Please select a valid application to send a message.');
        return;
      }

      await messageService.sendMessage({
        application_id: selectedClaimId,
        sender_id: user.id,
        sender_type: 'user',
        message: messageText,
        is_read: false
      });

      setMessageText('');
      alert('Message sent successfully!');
      await loadApplicationData(selectedClaimId);
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Error sending message. Please try again.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (!selectedClaimId || !user) {
      alert('Please select an application before uploading documents.');
      return;
    }

    try {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          alert(`File ${file.name} is too large. Maximum size is 10MB.`);
          continue;
        }

        const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
          alert(`File ${file.name} is not a supported format. Please upload PDF, DOC, DOCX, or image files.`);
          continue;
        }

        await documentService.uploadDocument({
          application_id: selectedClaimId,
          user_id: user.id,
          document_type: 'other',
          file_name: `${Date.now()}_${file.name}`,
          file_url: '',
          file_size: file.size,
          mime_type: file.type
        });
      }

      alert(`${files.length} document(s) uploaded successfully!`);
      await loadApplicationData(selectedClaimId);
    } catch (error) {
      console.error('Error uploading documents:', error);
      alert('Error uploading documents. Please try again.');
    }
  };

  const handleSaveBanking = async () => {
    if (!user) return;

    try {
      await bankingService.saveBankingDetails({
        user_id: user.id,
        account_holder_name: bankingForm.accountHolderName,
        bank_name: bankingForm.bankName,
        account_number: bankingForm.accountNumber,
        routing_number: bankingForm.routingNumber,
        account_type: bankingForm.accountType
      });

      alert('Banking details saved successfully!');
      loadDashboardData();
    } catch (error) {
      console.error('Error saving banking details:', error);
      alert('Error saving banking details. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      submitted: 'bg-blue-100 text-blue-800',
      under_review: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      funded: 'bg-teal-100 text-teal-800',
      rejected: 'bg-red-100 text-red-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  const selectedClaim = claims.find(c => c.id === selectedClaimId);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
          <p className="text-gray-600 text-lg">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Modern Header */}
      <header className="bg-white/80 backdrop-blur-lg shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-teal-600 p-2 rounded-xl">
                <DollarSign className="w-8 h-8 text-white" />
              </div>
              <div>
                <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-teal-600 bg-clip-text text-transparent">
                  ClaimCashNow
                </span>
                <p className="text-sm text-gray-500">Client Portal</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Bell className="w-6 h-6 text-gray-600 hover:text-blue-600 cursor-pointer transition-colors" />
                {notifications.filter(n => !n.is_read).length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {notifications.filter(n => !n.is_read).length}
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-teal-600 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-gray-900">{profileData.fullName || 'User'}</p>
                  <p className="text-xs text-gray-500">Client</p>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center space-x-2 text-gray-700 hover:text-red-600 transition-colors px-3 py-2 rounded-lg hover:bg-red-50"
              >
                <LogOut className="w-5 h-5" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {profileData.fullName || 'User'}
          </h1>
          <p className="text-gray-600">Track your applications and manage your funding requests</p>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-teal-600 rounded-2xl p-6 text-white shadow-xl">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold mb-2">Ready to apply for funding?</h2>
                <p className="text-blue-100">Get the cash you need while waiting for your settlement</p>
              </div>
              <a
                href="/apply"
                className="bg-white text-blue-600 px-6 py-3 rounded-xl font-semibold hover:bg-blue-50 transition-colors flex items-center space-x-2 shadow-lg"
              >
                <Plus className="w-5 h-5" />
                <span>New Application</span>
              </a>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar - Application Selector */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Applications</h3>
              
              {claims.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No applications yet</p>
                  <a
                    href="/apply"
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Start Application</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-3">
                  {claims.map((claim) => (
                    <button
                      key={claim.id}
                      onClick={() => setSelectedClaimId(claim.id)}
                      className={`w-full text-left p-4 rounded-xl transition-all duration-200 ${
                        selectedClaimId === claim.id
                          ? 'bg-blue-50 border-2 border-blue-200 shadow-md'
                          : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium text-gray-900 text-sm">
                          {claim.accident_type?.replace('_', ' ').toUpperCase()}
                        </h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(claim.status)}`}>
                          {getStatusText(claim.status)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mb-1">{claim.accident_date}</p>
                      <p className="text-xs text-gray-500">
                        ${claim.requested_amount?.toLocaleString()}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            {/* Tab Navigation */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/20 mb-6">
              <div className="border-b border-gray-200/50">
                <nav className="flex space-x-1 px-6">
                  {[
                    { id: 'overview', label: 'Overview', icon: TrendingUp },
                    { id: 'documents', label: 'Documents', icon: Upload },
                    { id: 'messages', label: 'Messages', icon: MessageSquare },
                    { id: 'details', label: 'Details', icon: FileText },
                    { id: 'profile', label: 'Profile', icon: User }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as TabType)}
                      className={`flex items-center space-x-2 py-4 px-6 border-b-2 font-medium text-sm transition-all duration-200 ${
                        activeTab === tab.id
                          ? 'border-blue-500 text-blue-600 bg-blue-50/50'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50/50'
                      }`}
                    >
                      <tab.icon className="w-5 h-5" />
                      <span>{tab.label}</span>
                      {tab.id === 'messages' && messages.filter(m => !m.is_read && m.sender_id !== user?.id).length > 0 && (
                        <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                          {messages.filter(m => !m.is_read && m.sender_id !== user?.id).length}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-8">
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {selectedClaim ? (
                      <>
                        {/* Application Details */}
                        <div className="bg-gradient-to-r from-blue-50 to-teal-50 rounded-2xl p-6">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-xl font-semibold text-gray-900">
                                {selectedClaim.accident_type?.replace('_', ' ').toUpperCase()} Case
                              </h3>
                              <p className="text-gray-600">Application ID: {selectedClaim.id.slice(0, 8)}</p>
                            </div>
                            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(selectedClaim.status)}`}>
                              {getStatusText(selectedClaim.status)}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <p className="text-sm text-gray-500">Requested Amount</p>
                              <p className="text-2xl font-bold text-gray-900">
                                ${selectedClaim.requested_amount?.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Accident Date</p>
                              <p className="text-lg font-semibold text-gray-900">
                                {selectedClaim.accident_date}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Attorney</p>
                              <p className="text-lg font-semibold text-gray-900">
                                {selectedClaim.attorney_name || 'Not provided'}
                              </p>
                            </div>
                          </div>

                          {selectedClaim.approved_amount && (
                            <div className="mt-4 p-4 bg-green-50 rounded-xl border border-green-200">
                              <p className="text-sm text-green-600 font-medium">Approved Amount</p>
                              <p className="text-2xl font-bold text-green-800">
                                ${selectedClaim.approved_amount.toLocaleString()}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Progress Timeline */}
                        <div className="bg-white/60 rounded-2xl p-6">
                          <h4 className="text-lg font-semibold text-gray-900 mb-4">Application Progress</h4>
                          <div className="space-y-4">
                            {[
                              { step: 'Submitted', completed: selectedClaim.submitted_at !== null, date: selectedClaim.submitted_at },
                              { step: 'Under Review', completed: ['under_review', 'approved', 'funded'].includes(selectedClaim.status), date: null },
                              { step: 'Approved', completed: ['approved', 'funded'].includes(selectedClaim.status), date: null },
                              { step: 'Funded', completed: selectedClaim.status === 'funded', date: null }
                            ].map((item, index) => (
                              <div key={index} className="flex items-center space-x-4">
                                <div className={`w-4 h-4 rounded-full ${
                                  item.completed ? 'bg-green-500' : 'bg-gray-300'
                                }`} />
                                <div className="flex-1">
                                  <p className={`font-medium ${item.completed ? 'text-green-800' : 'text-gray-500'}`}>
                                    {item.step}
                                  </p>
                                  {item.date && (
                                    <p className="text-sm text-gray-500">
                                      {new Date(item.date).toLocaleDateString()}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Quick Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-blue-50 p-4 rounded-xl">
                            <div className="flex items-center space-x-3">
                              <FileText className="w-8 h-8 text-blue-600" />
                              <div>
                                <p className="text-sm text-gray-600">Documents</p>
                                <p className="text-xl font-bold text-gray-900">{documents.length}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="bg-green-50 p-4 rounded-xl">
                            <div className="flex items-center space-x-3">
                              <MessageSquare className="w-8 h-8 text-green-600" />
                              <div>
                                <p className="text-sm text-gray-600">Messages</p>
                                <p className="text-xl font-bold text-gray-900">{messages.length}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="bg-purple-50 p-4 rounded-xl">
                            <div className="flex items-center space-x-3">
                              <Clock className="w-8 h-8 text-purple-600" />
                              <div>
                                <p className="text-sm text-gray-600">Days Since Submitted</p>
                                <p className="text-xl font-bold text-gray-900">
                                  {selectedClaim.submitted_at 
                                    ? Math.floor((Date.now() - new Date(selectedClaim.submitted_at).getTime()) / (1000 * 60 * 60 * 24))
                                    : 'N/A'
                                  }
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-12">
                        <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No Application Selected</h3>
                        <p className="text-gray-600 mb-6">Select an application from the sidebar to view details</p>
                        <a
                          href="/apply"
                          className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors inline-flex items-center space-x-2"
                        >
                          <Plus className="w-5 h-5" />
                          <span>Create New Application</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Documents Tab */}
                {activeTab === 'documents' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-semibold text-gray-900">Documents</h3>
                      {selectedClaimId && (
                        <div>
                          <input
                            type="file"
                            id="document-upload"
                            multiple
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            onChange={handleFileUpload}
                            className="hidden"
                          />
                          <label
                            htmlFor="document-upload"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium transition-colors cursor-pointer inline-flex items-center space-x-2 shadow-lg"
                          >
                            <Upload className="w-5 h-5" />
                            <span>Upload Document</span>
                          </label>
                        </div>
                      )}
                    </div>

                    {!selectedClaimId ? (
                      <div className="text-center py-12">
                        <Upload className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">Select an application to manage documents</p>
                      </div>
                    ) : documents.length === 0 ? (
                      <div className="text-center py-12">
                        <Upload className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-4">No documents uploaded for this application</p>
                        <p className="text-sm text-gray-400">Upload your supporting documents here</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {documents.map((doc) => (
                          <div key={doc.id} className="bg-white/60 rounded-xl p-4 border border-gray-200">
                            <div className="flex items-start space-x-3">
                              <FileText className="w-8 h-8 text-gray-400 mt-1" />
                              <div className="flex-1">
                                <h4 className="font-medium text-gray-900">{doc.file_name}</h4>
                                <p className="text-sm text-gray-500 mt-1">
                                  {doc.document_type.replace('_', ' ').toUpperCase()} •
                                  {doc.file_size ? (doc.file_size / 1024 / 1024).toFixed(2) : '0'} MB
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {new Date(doc.created_at).toLocaleDateString()}
                                </p>
                                <span className="inline-block px-2 py-1 rounded-full text-xs font-medium mt-2 bg-green-100 text-green-800">
                                  UPLOADED
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Messages Tab */}
                {activeTab === 'messages' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900">Messages</h3>
                    
                    {!selectedClaimId ? (
                      <div className="text-center py-12">
                        <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">Select an application to view messages</p>
                      </div>
                    ) : (
                      <>
                        {/* Message Thread */}
                        <div className="bg-gray-50 rounded-xl p-6 max-h-96 overflow-y-auto">
                          {messages.length === 0 ? (
                            <p className="text-gray-500 text-center py-8">No messages yet for this application</p>
                          ) : (
                            <div className="space-y-4">
                              {messages.map((message) => (
                                <div
                                  key={message.id}
                                  className={`flex ${message.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                                    message.sender_type === 'user'
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-teal-600 text-white'
                                  }`}>
                                    <p className="text-sm">{message.message}</p>
                                    <p className={`text-xs mt-2 ${
                                      message.sender_type === 'user' ? 'text-blue-100' : 'text-teal-100'
                                    }`}>
                                      {new Date(message.created_at).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Send Message */}
                        <div className="flex space-x-4">
                          <input
                            type="text"
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            placeholder="Type your message..."
                            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                          />
                          <button
                            onClick={handleSendMessage}
                            disabled={!messageText.trim()}
                            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center space-x-2"
                          >
                            <Send className="w-5 h-5" />
                            <span>Send</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Details Tab */}
                {activeTab === 'details' && (
                  <div className="space-y-6">
                    {selectedClaimId && claims.find(c => c.id === selectedClaimId) ? (
                      <>
                        {/* Accident Details Block */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <Calendar className="w-5 h-5 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">Accident Details</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Accident Date</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.accident_date
                                  ? new Date(claims.find(c => c.id === selectedClaimId)!.accident_date).toLocaleDateString('en-US', {
                                      month: 'long',
                                      day: 'numeric',
                                      year: 'numeric'
                                    })
                                  : 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Accident Type</label>
                              <p className="text-gray-900 font-medium capitalize">
                                {claims.find(c => c.id === selectedClaimId)?.accident_type?.replace('_', ' ') || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Location</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.accident_location || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Injury Type</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.injury_description || 'Not provided'}
                              </p>
                            </div>
                            <div className="col-span-full">
                              <label className="block text-sm font-medium text-gray-600 mb-1">Accident Description</label>
                              <p className="text-gray-900">
                                {claims.find(c => c.id === selectedClaimId)?.accident_details || 'Not provided'}
                              </p>
                            </div>
                            <div className="col-span-full">
                              <label className="block text-sm font-medium text-gray-600 mb-1">Medical Treatment</label>
                              <p className="text-gray-900">
                                {claims.find(c => c.id === selectedClaimId)?.medical_treatment || 'Not provided'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Attorney Details Block */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                              <User className="w-5 h-5 text-green-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">Attorney Information</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Attorney Name</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.attorney_name || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Law Firm</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.law_firm || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Attorney Email</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.attorney_email || 'Not provided'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Attorney Phone</label>
                              <p className="text-gray-900 font-medium">
                                {claims.find(c => c.id === selectedClaimId)?.attorney_phone || 'Not provided'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Requested Amount & Purpose Block */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                              <DollarSign className="w-5 h-5 text-purple-600" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">Funding Information</h3>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Requested Amount</label>
                              <p className="text-2xl font-bold text-gray-900">
                                {claims.find(c => c.id === selectedClaimId)?.requested_amount
                                  ? new Intl.NumberFormat('en-US', {
                                      style: 'currency',
                                      currency: 'USD',
                                      minimumFractionDigits: 0
                                    }).format(claims.find(c => c.id === selectedClaimId)!.requested_amount)
                                  : '$0'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-600 mb-1">Estimated Settlement</label>
                              <p className="text-2xl font-bold text-gray-900">
                                {claims.find(c => c.id === selectedClaimId)?.estimated_settlement
                                  ? new Intl.NumberFormat('en-US', {
                                      style: 'currency',
                                      currency: 'USD',
                                      minimumFractionDigits: 0
                                    }).format(claims.find(c => c.id === selectedClaimId)!.estimated_settlement)
                                  : '$0'}
                              </p>
                            </div>
                            <div className="col-span-full">
                              <label className="block text-sm font-medium text-gray-600 mb-1">Funding Purpose</label>
                              <p className="text-gray-900">
                                {claims.find(c => c.id === selectedClaimId)?.funding_purpose || 'Not provided'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="bg-gray-50 rounded-xl p-8 text-center">
                        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-600">No application selected. Please select an application to view details.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Profile Tab */}
                {activeTab === 'profile' && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-semibold text-gray-900">Profile Information</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                        <input
                          type="text"
                          value={profileData.fullName}
                          onChange={(e) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                        <input
                          type="email"
                          value={profileData.email}
                          onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                        <input
                          type="tel"
                          value={profileData.phone}
                          onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</label>
                        <input
                          type="date"
                          value={profileData.dateOfBirth}
                          onChange={(e) => setProfileData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                        <input
                          type="text"
                          value={profileData.address}
                          onChange={(e) => setProfileData(prev => ({ ...prev, address: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                        <input
                          type="text"
                          value={profileData.city}
                          onChange={(e) => setProfileData(prev => ({ ...prev, city: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                        <input
                          type="text"
                          value={profileData.state}
                          onChange={(e) => setProfileData(prev => ({ ...prev, state: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code</label>
                        <input
                          type="text"
                          value={profileData.zipCode}
                          onChange={(e) => setProfileData(prev => ({ ...prev, zipCode: e.target.value }))}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-6 border-t border-gray-200">
                      <button
                        onClick={async () => {
                          try {
                            // Update user metadata
                            const { error: updateError } = await supabase.auth.updateUser({
                              data: {
                                full_name: profileData.fullName,
                                phone: profileData.phone
                              }
                            });

                            if (updateError) throw updateError;

                            // Update latest claim if exists
                            if (claims.length > 0) {
                              const latestClaim = claims[0];
                              await supabase
                                .from('claim_applications')
                                .update({
                                  full_name: profileData.fullName,
                                  email: profileData.email,
                                  phone: profileData.phone,
                                  address: profileData.address,
                                  city: profileData.city,
                                  state: profileData.state,
                                  zip_code: profileData.zipCode,
                                  date_of_birth: profileData.dateOfBirth || null
                                })
                                .eq('id', latestClaim.id);
                            }

                            alert('Profile updated successfully!');
                            loadDashboardData();
                          } catch (error) {
                            console.error('Error updating profile:', error);
                            alert('Failed to update profile. Please try again.');
                          }
                        }}
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};