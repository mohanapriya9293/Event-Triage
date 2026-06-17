import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import JoblogicLogo from './JoblogicLogo';
import { getBoothName } from '../data/boothEnum';

export default function SecureBoothLayout() {
  const navigate = useNavigate();
  const staffName = localStorage.getItem('staffName');
  const boothId = localStorage.getItem('boothId');

  const handleLogout = () => {
    localStorage.removeItem('boothToken');
    localStorage.removeItem('boothId');
    localStorage.removeItem('staffName');
    navigate('/secure/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#0D3443] to-[#00809B]">
      {/* Header */}
      <header className="bg-white/90 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <div className="flex items-center">
              <JoblogicLogo className="h-8" />
            </div>

            {/* Booth and Staff Info */}
            <div className="flex items-center space-x-6">
              <div className="text-right text-[#0D3443]">
                <div className="text-sm">
                  Staff: <span className="text-[#00809B]">{staffName}</span>
                </div>
                <div className="font-medium">
                  {getBoothName(boothId)}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-1.5 text-sm font-medium hover:text-[#00809B] text-[#0D3443] rounded"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 bg-gray-50">
        <Outlet />
      </main>
    </div>
  );
}