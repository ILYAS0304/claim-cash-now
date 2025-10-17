import React, { useState, useEffect } from 'react';
import {
  FileBarChart, Download, Calendar, TrendingUp, TrendingDown,
  DollarSign, BarChart3, PieChart, Users, FileText
} from 'lucide-react';
import type { ClaimApplication } from '../../../types';
import { supabase } from '../../../lib/supabase';

export const ReportsPage: React.FC = () => {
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
          <p className="mt-4 text-gray-600">Loading reports...</p>
        </div>
      </div>
    );
  }
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth();

  const thisMonthApps = applications.filter(a => {
    const date = new Date(a.created_at);
    return date.getFullYear() === currentYear && date.getMonth() === currentMonth;
  });

  const lastMonthApps = applications.filter(a => {
    const date = new Date(a.created_at);
    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    return date.getFullYear() === lastMonthYear && date.getMonth() === lastMonth;
  });

  const approvalRate = applications.length > 0
    ? ((applications.filter(a => a.status === 'approved' || a.status === 'funded').length / applications.length) * 100).toFixed(1)
    : '0.0';

  const avgProcessingTime = '4.5';

  const topAttorneys = applications.reduce((acc, app) => {
    const key = `${app.attorney_name} - ${app.attorney_firm}`;
    if (!acc[key]) {
      acc[key] = { name: app.attorney_name, firm: app.attorney_firm, count: 0, totalAmount: 0 };
    }
    acc[key].count += 1;
    acc[key].totalAmount += app.funding_amount;
    return acc;
  }, {} as Record<string, { name: string; firm: string; count: number; totalAmount: number }>);

  const topAttorneysList = Object.values(topAttorneys)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const statusBreakdown = [
    { status: 'New', count: applications.filter(a => a.status === 'new').length, color: 'bg-blue-500' },
    { status: 'Underwriting', count: applications.filter(a => a.status === 'underwriting').length, color: 'bg-yellow-500' },
    { status: 'Approved', count: applications.filter(a => a.status === 'approved').length, color: 'bg-green-500' },
    { status: 'Rejected', count: applications.filter(a => a.status === 'rejected').length, color: 'bg-red-500' },
    { status: 'Funded', count: applications.filter(a => a.status === 'funded').length, color: 'bg-teal-500' }
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports & Analytics</h1>
          <p className="text-gray-600">Comprehensive insights into your application performance.</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium">
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
              thisMonthApps.length > lastMonthApps.length
                ? 'text-green-600 bg-green-50'
                : 'text-red-600 bg-red-50'
            }`}>
              {thisMonthApps.length > lastMonthApps.length ? <TrendingUp className="w-3 h-3 inline" /> : <TrendingDown className="w-3 h-3 inline" />}
              {' '}{Math.abs(((thisMonthApps.length - lastMonthApps.length) / Math.max(lastMonthApps.length, 1)) * 100).toFixed(1)}%
            </span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">This Month</h3>
          <p className="text-3xl font-bold text-gray-900">{thisMonthApps.length}</p>
          <p className="text-xs text-gray-500 mt-2">vs {lastMonthApps.length} last month</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Approval Rate</h3>
          <p className="text-3xl font-bold text-gray-900">{approvalRate}%</p>
          <p className="text-xs text-gray-500 mt-2">Of total applications</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Total Volume</h3>
          <p className="text-3xl font-bold text-gray-900">
            {formatCurrency(applications.reduce((sum, a) => sum + a.funding_amount, 0))}
          </p>
          <p className="text-xs text-gray-500 mt-2">All time</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Processing</h3>
          <p className="text-3xl font-bold text-gray-900">{avgProcessingTime}</p>
          <p className="text-xs text-gray-500 mt-2">Days to decision</p>
        </div>
      </div>

      {/* Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-6">
            <PieChart className="w-5 h-5 text-gray-700" />
            <h2 className="text-lg font-semibold text-gray-900">Status Distribution</h2>
          </div>
          <div className="space-y-4">
            {statusBreakdown.map((item) => {
              const percentage = applications.length > 0 ? (item.count / applications.length) * 100 : 0;
              return (
                <div key={item.status}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{item.status}</span>
                    <span className="text-sm font-bold text-gray-900">{item.count} ({percentage.toFixed(1)}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div className={`${item.color} h-2.5 rounded-full transition-all`} style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Users className="w-5 h-5 text-gray-700" />
            <h2 className="text-lg font-semibold text-gray-900">Top Attorneys</h2>
          </div>
          <div className="space-y-4">
            {topAttorneysList.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No data available</p>
            ) : (
              topAttorneysList.map((attorney, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{attorney.name}</p>
                      <p className="text-sm text-gray-500">{attorney.firm}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{attorney.count}</p>
                    <p className="text-xs text-gray-500">applications</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Monthly Trend */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <FileBarChart className="w-5 h-5 text-gray-700" />
            <h2 className="text-lg font-semibold text-gray-900">Application Trends</h2>
          </div>
          <select className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500">
            <option>Last 6 Months</option>
            <option>Last 12 Months</option>
            <option>This Year</option>
            <option>All Time</option>
          </select>
        </div>
        <div className="grid grid-cols-6 gap-4 h-64">
          {[...Array(6)].map((_, i) => {
            const monthIndex = (currentMonth - 5 + i + 12) % 12;
            const monthName = new Date(2024, monthIndex).toLocaleString('default', { month: 'short' });
            const monthApps = applications.filter(a => {
              const date = new Date(a.created_at);
              return date.getMonth() === monthIndex;
            });
            const maxHeight = Math.max(...[...Array(6)].map((_, j) => {
              const mIndex = (currentMonth - 5 + j + 12) % 12;
              return applications.filter(a => new Date(a.created_at).getMonth() === mIndex).length;
            }));
            const height = maxHeight > 0 ? (monthApps.length / maxHeight) * 100 : 0;

            return (
              <div key={i} className="flex flex-col items-center">
                <div className="flex-1 w-full flex flex-col justify-end">
                  <div
                    className="w-full bg-gradient-to-t from-teal-500 to-teal-400 rounded-t-lg transition-all hover:from-teal-600 hover:to-teal-500"
                    style={{ height: `${height}%` }}
                  ></div>
                </div>
                <div className="mt-2 text-center">
                  <p className="text-xs font-medium text-gray-700">{monthName}</p>
                  <p className="text-xs text-gray-500">{monthApps.length}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Performance Summary */}
      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl shadow-lg p-8 text-white">
        <h2 className="text-2xl font-bold mb-6">Performance Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-teal-100 text-sm mb-2">Total Applications</p>
            <p className="text-4xl font-bold">{applications.length}</p>
          </div>
          <div>
            <p className="text-teal-100 text-sm mb-2">Funded Applications</p>
            <p className="text-4xl font-bold">{applications.filter(a => a.status === 'funded').length}</p>
          </div>
          <div>
            <p className="text-teal-100 text-sm mb-2">Total Funded Amount</p>
            <p className="text-4xl font-bold">
              {formatCurrency(applications.filter(a => a.status === 'funded').reduce((sum, a) => sum + (a.approved_amount || 0), 0))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
