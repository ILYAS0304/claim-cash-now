import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DollarSign, TrendingUp, TrendingDown, Calendar, User,
  Building, ArrowUpRight, ArrowDownRight, PieChart, BarChart3
} from 'lucide-react';
import type { ClaimApplication } from '../../../types';
import { supabase } from '../../../lib/supabase';

export const PortfolioPage: React.FC = () => {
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

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading portfolio...</p>
        </div>
      </div>
    );
  }
  const fundedApplications = applications.filter(a => a.status === 'funded');
  const approvedApplications = applications.filter(a => a.status === 'approved');

  const totalFunded = fundedApplications.reduce((sum, a) => sum + (a.approved_amount || 0), 0);
  const totalApproved = approvedApplications.reduce((sum, a) => sum + (a.approved_amount || 0), 0);
  const totalPortfolioValue = totalFunded + totalApproved;
  const avgFundedAmount = fundedApplications.length > 0 ? totalFunded / fundedApplications.length : 0;

  const portfolioApplications = [...fundedApplications, ...approvedApplications].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  const monthlyData = portfolioApplications.reduce((acc, app) => {
    const month = new Date(app.created_at).toLocaleString('default', { month: 'short', year: 'numeric' });
    if (!acc[month]) {
      acc[month] = { count: 0, amount: 0 };
    }
    acc[month].count += 1;
    acc[month].amount += app.approved_amount || 0;
    return acc;
  }, {} as Record<string, { count: number; amount: number }>);

  const monthlyEntries = Object.entries(monthlyData).slice(-6);

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Portfolio Overview</h1>
        <p className="text-gray-600">Track your funded and approved applications portfolio performance.</p>
      </div>

      {/* Portfolio Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
            <TrendingUp className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-medium opacity-90 mb-1">Total Portfolio Value</h3>
          <p className="text-3xl font-bold">{formatCurrency(totalPortfolioValue)}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Total Funded</h3>
          <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalFunded)}</p>
          <p className="text-sm text-gray-500 mt-2">{fundedApplications.length} applications</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Approved (Pending)</h3>
          <p className="text-3xl font-bold text-gray-900">{formatCurrency(totalApproved)}</p>
          <p className="text-sm text-gray-500 mt-2">{approvedApplications.length} applications</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <PieChart className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Funded Amount</h3>
          <p className="text-3xl font-bold text-gray-900">{formatCurrency(avgFundedAmount)}</p>
          <p className="text-sm text-gray-500 mt-2">Per application</p>
        </div>
      </div>

      {/* Monthly Performance */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Monthly Performance (Last 6 Months)</h2>
        <div className="space-y-4">
          {monthlyEntries.map(([month, data]) => {
            const maxAmount = Math.max(...monthlyEntries.map(([_, d]) => d.amount));
            const percentage = (data.amount / maxAmount) * 100;
            return (
              <div key={month}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{month}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-500">{data.count} applications</span>
                    <span className="text-sm font-bold text-gray-900">{formatCurrency(data.amount)}</span>
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div className="bg-gradient-to-r from-teal-500 to-teal-600 h-3 rounded-full transition-all" style={{ width: `${percentage}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Portfolio Applications */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Portfolio Applications</h2>
        <div className="space-y-3">
          {portfolioApplications.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No portfolio applications yet</p>
            </div>
          ) : (
            portfolioApplications.map((app) => (
              <div
                key={app.id}
                onClick={() => navigate('/admin/portfolio')}
                className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer border border-gray-100"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    app.status === 'funded' ? 'bg-green-100' : 'bg-blue-100'
                  }`}>
                    <User className={`w-5 h-5 ${
                      app.status === 'funded' ? 'text-green-600' : 'text-blue-600'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{app.plaintiff_name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-sm text-gray-500 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {app.attorney_name}
                      </span>
                      <span className="text-sm text-gray-500 flex items-center gap-1">
                        <Building className="w-3 h-3" />
                        {app.attorney_firm}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{formatCurrency(app.approved_amount || 0)}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(app.created_at)}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    app.status === 'funded'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {app.status}
                  </span>
                  <ArrowUpRight className="w-5 h-5 text-gray-400" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
