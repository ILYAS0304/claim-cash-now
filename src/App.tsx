import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { LandingPage } from './components/LandingPage';
import { AuthForm } from './components/AuthForm';
import { Dashboard } from './components/Dashboard';
import { HowItWorks } from './components/pages/HowItWorks';
import { AboutUs } from './components/pages/AboutUs';
import { Contact } from './components/pages/Contact';
import { NewApplicationForm } from './components/application/NewApplicationForm';
import { ModernApplicationForm } from './components/application/ModernApplicationForm';
import { AdminLayout } from './components/admin/AdminLayout';
import { DashboardPage } from './components/admin/pages/DashboardPage';
import { ApplicationsOpenPage } from './components/admin/pages/ApplicationsOpenPage';
import { ApplicationsRejectedPage } from './components/admin/pages/ApplicationsRejectedPage';
import { PortfolioPage } from './components/admin/pages/PortfolioPage';
import { ReportsPage } from './components/admin/pages/ReportsPage';
import { ProfilePage } from './components/admin/pages/ProfilePage';

function AppContent() {
  const { user, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={
          !user ? (
            showAuth ? (
              <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-teal-50 flex items-center justify-center p-4">
                <AuthForm
                  mode={authMode}
                  onToggleMode={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
                  onBack={() => setShowAuth(false)}
                />
              </div>
            ) : (
              <LandingPage
                onGetStarted={() => {
                  setAuthMode('signup');
                  setShowAuth(true);
                }}
                onSignIn={() => {
                  setAuthMode('signin');
                  setShowAuth(true);
                }}
              />
            )
          ) : (
            <Navigate to={user.user_metadata?.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />
          )
        } />

        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/about" element={<AboutUs />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/apply" element={<ModernApplicationForm />} />
        <Route path="/apply-classic" element={<NewApplicationForm />} />

        {/* Protected User Routes */}
        <Route path="/dashboard/*" element={
          user && user.user_metadata?.role !== 'admin' ? (
            <Dashboard />
          ) : (
            <Navigate to="/" replace />
          )
        } />

        {/* Protected Admin Routes */}
        <Route path="/admin" element={
          user && user.user_metadata?.role === 'admin' ? (
            <AdminLayout />
          ) : (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
              <div className="text-center max-w-md mx-auto p-6">
                <div className="bg-yellow-100 p-4 rounded-lg mb-4">
                  <h2 className="text-lg font-semibold text-yellow-800 mb-2">Access Denied</h2>
                  <p className="text-yellow-700">
                    {user ? 'You do not have admin privileges.' : 'Please sign in as an admin.'}
                  </p>
                  <p className="text-sm text-yellow-600 mt-2">
                    Current role: {user?.user_metadata?.role || 'none'}
                  </p>
                </div>
                <button
                  onClick={() => window.location.href = '/'}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Go to Home
                </button>
              </div>
            </div>
          )
        }>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="applications/open" element={<ApplicationsOpenPage />} />
          <Route path="applications/open/:id" element={<ApplicationsOpenPage />} />
          <Route path="applications/rejected" element={<ApplicationsRejectedPage />} />
          <Route path="applications/rejected/:id" element={<ApplicationsRejectedPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Catch all route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default function App() {
  return <AppContent />;
}
