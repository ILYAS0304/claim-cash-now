import React, { useState } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import {
  Menu,
  LayoutDashboard,
  FileText,
  Briefcase,
  BarChart3,
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [applicationsOpen, setApplicationsOpen] = useState(true);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-50 via-white to-teal-50">
      {/* Left Sidebar */}
      <div className={`bg-gradient-to-b from-teal-700 via-teal-600 to-teal-800 text-white transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'} flex flex-col shadow-2xl`}>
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
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-white text-teal-700 shadow-lg font-semibold'
                  : 'text-teal-50 hover:bg-teal-600/50'
              }`
            }
          >
            <LayoutDashboard className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Dashboard</span>}
          </NavLink>

          {/* Applications with Submenu */}
          <div>
            <button
              onClick={() => setApplicationsOpen(!applicationsOpen)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-teal-50 hover:bg-teal-600/50"
            >
              <FileText className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && (
                <>
                  <span className="flex-1 text-left">Applications</span>
                  {applicationsOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </>
              )}
            </button>
            {applicationsOpen && sidebarOpen && (
              <div className="ml-4 mt-2 space-y-1">
                <NavLink
                  to="/admin/applications/open"
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                      isActive
                        ? 'bg-teal-500 text-white font-medium'
                        : 'text-teal-100 hover:bg-teal-600/50'
                    }`
                  }
                >
                  Open Applications
                </NavLink>
                <NavLink
                  to="/admin/applications/rejected"
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                      isActive
                        ? 'bg-teal-500 text-white font-medium'
                        : 'text-teal-100 hover:bg-teal-600/50'
                    }`
                  }
                >
                  Rejected Applications
                </NavLink>
              </div>
            )}
          </div>

          <NavLink
            to="/admin/portfolio"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-white text-teal-700 shadow-lg font-semibold'
                  : 'text-teal-50 hover:bg-teal-600/50'
              }`
            }
          >
            <Briefcase className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Portfolio</span>}
          </NavLink>

          <NavLink
            to="/admin/reports"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-white text-teal-700 shadow-lg font-semibold'
                  : 'text-teal-50 hover:bg-teal-600/50'
              }`
            }
          >
            <BarChart3 className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Reports</span>}
          </NavLink>

          <NavLink
            to="/admin/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-white text-teal-700 shadow-lg font-semibold'
                  : 'text-teal-50 hover:bg-teal-600/50'
              }`
            }
          >
            <Settings className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Profile Settings</span>}
          </NavLink>
        </nav>

        <div className="p-4 border-t border-teal-500/30">
          {sidebarOpen && (
            <div className="mb-4 px-4">
              <p className="text-xs text-teal-200">Signed in as</p>
              <p className="text-sm font-medium text-white truncate">{user?.email}</p>
            </div>
          )}
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-teal-50 hover:bg-red-600/80 transition-all"
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto">
        <Outlet />
      </div>
    </div>
  );
};
