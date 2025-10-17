import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Clock, DollarSign, TrendingUp, CheckCircle,
  AlertCircle, XCircle, ArrowRight, Calendar, Users
} from 'lucide-react';
import type { ClaimApplication } from '../../../types';
import { supabase } from '../../../lib/supabase';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ClaimApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const { data, error } = await supabase
        .from('claim_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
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

  const getStatusIcon = (status: string) => {
    const icons: Record<string, React.ReactNode> = {
      new: <FileText className="w-4 h-4" />,
      underwriting: <Clock className="w-4 h-4" />,
      approved: <CheckCircle className="w-4 h-4" />,
      rejected: <XCircle className="w-4 h-4" />,
      funded: <DollarSign className="w-4 h-4" />
    };
    return icons[status] || <FileText className="w-4 h-4" />;
  };

  // Calculate stats
  const stats = {
    totalApplications: applications.length,
    openApplications: applications.filter(a => ['new', 'underwriting'].includes(a.status)).length,
    approvedApplications: applications.filter(a => a.status === 'approved').length,
    rejectedApplications: applications.filter(a => a.status === 'rejected').length,
    portfolioValue: applications
      .filter(a => ['approved', 'funded'].includes(a.status))
      .reduce((sum, a) => sum + (a.approved_amount || 0), 0),
    avgFundingAmount: applications.length > 0
      ? applications.reduce((sum, a) => sum + a.funding_amount, 0) / applications.length
      : 0
  };

  // Calculate monthly stats (simplified - showing 0 growth)
  const monthlyStats = {
    totalGrowth: 0,
    openGrowth: 0,
    portfolioGrowth: 0,
    avgFundingGrowth: 0
  };

  const recentApplications = applications.slice(0, 5);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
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
            <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-teal-600" />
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

      {/* Status Breakdown and Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Application Status Distribution</h2>
          <div className="space-y-4">
            {[
              { status: 'new', label: 'New Applications', count: applications.filter(a => a.status === 'new').length, color: 'bg-blue-500', percentage: (applications.filter(a => a.status === 'new').length / Math.max(applications.length, 1)) * 100 },
              { status: 'underwriting', label: 'In Underwriting', count: applications.filter(a => a.status === 'underwriting').length, color: 'bg-yellow-500', percentage: (applications.filter(a => a.status === 'underwriting').length / Math.max(applications.length, 1)) * 100 },
              { status: 'approved', label: 'Approved', count: stats.approvedApplications, color: 'bg-green-500', percentage: (stats.approvedApplications / Math.max(applications.length, 1)) * 100 },
              { status: 'rejected', label: 'Rejected', count: stats.rejectedApplications, color: 'bg-red-500', percentage: (stats.rejectedApplications / Math.max(applications.length, 1)) * 100 },
              { status: 'funded', label: 'Funded', count: applications.filter(a => a.status === 'funded').length, color: 'bg-teal-500', percentage: (applications.filter(a => a.status === 'funded').length / Math.max(applications.length, 1)) * 100 }
            ].map((item) => (
              <div key={item.status}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{item.label}</span>
                  <span className="text-sm font-bold text-gray-900">{item.count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className={`${item.color} h-2.5 rounded-full transition-all`} style={{ width: `${item.percentage}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Quick Stats</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-blue-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Approval Rate</span>
              </div>
              <span className="text-lg font-bold text-gray-900">
                {applications.length > 0 ? ((stats.approvedApplications / applications.length) * 100).toFixed(1) : 0}%
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Rejection Rate</span>
              </div>
              <span className="text-lg font-bold text-gray-900">
                {applications.length > 0 ? ((stats.rejectedApplications / applications.length) * 100).toFixed(1) : 0}%
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Pending Review</span>
              </div>
              <span className="text-lg font-bold text-gray-900">{stats.openApplications}</span>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-green-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Total Funded</span>
              </div>
              <span className="text-lg font-bold text-gray-900">
                {formatCurrency(applications.filter(a => a.status === 'funded').reduce((sum, a) => sum + (a.approved_amount || 0), 0))}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Recent Applications</h2>
          <button className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          {recentApplications.map((app) => (
            <div
              key={app.id}
              onClick={() => navigate(`/admin/applications/open`)}
              className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer border border-gray-100"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                  <Users className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{app.plaintiff_name}</p>
                  <p className="text-sm text-gray-500">{app.attorney_name} • {app.attorney_firm}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{formatCurrency(app.funding_amount)}</p>
                  <p className="text-xs text-gray-500">{formatDate(app.created_at)}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                  {app.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
