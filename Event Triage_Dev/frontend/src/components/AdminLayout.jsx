// src/components/AdminLayout.jsx
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { logout } from '../utils/auth';
import BackgroundWatermark from './BackgroundWatermark';
import logo from './logo';
import ChangePasswordModal from './ChangePasswordModal';

function TabLink({ to, children }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `px-4 py-2 text-sm font-medium transition-colors ${
          isActive 
          ? 'bg-[#0D3443] text-white rounded-md'
          : 'text-gray-600 hover:bg-gray-100 rounded-md'
        }`
      }
      end
    >
      {children}
    </NavLink>
  );
}

export default function AdminLayout() {
  const { pathname } = useLocation();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [user] = useState(JSON.parse(localStorage.getItem('admin_session'))?.user || {});

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0D3443] to-[#00809B]">
      <BackgroundWatermark />
      <div className="relative z-10">
        {/* Top Header with Logo */}
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
            <div className="w-32">
              <logo />
            </div>
            <div className="flex items-center space-x-4">
              {/* Username display */}
              <span className="text-sm font-medium text-gray-700">
                Welcome, {user.username}
              </span>
              <div className="h-4 w-px bg-gray-300" /> {/* Vertical divider */}
              <NavLink
                to="/create-account"
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
              >
                Create Account
              </NavLink>
              <button
                onClick={() => setShowChangePassword(true)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
              >
                Change Password
              </button>
              <button
                onClick={logout}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Navigation Section */}
        <nav className="bg-white/90 backdrop-blur-sm border-b">
          <div className="max-w-7xl mx-auto px-6 py-3">
            <div className="flex items-center space-x-6">
              <TabLink to="/admin">Analytics</TabLink>
              <TabLink to="/admin/attendees">Attendees</TabLink>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Outlet />
        </div>
      </div>
      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </div>
  );
}
