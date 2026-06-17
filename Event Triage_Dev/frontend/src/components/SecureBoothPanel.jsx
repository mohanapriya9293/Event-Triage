import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBoothName } from '../data/boothEnum';
import BoothAddAttendee from './BoothAddAttendee';
import { Button } from 'antd';
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export default function SecureBoothPanel() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const boothId = localStorage.getItem('boothId');
  const staffName = localStorage.getItem('staffName');
  const token = localStorage.getItem('boothToken');
  const [showAllAttendees, setShowAllAttendees] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    if (!token || !boothId) {
      navigate('/secure/login');
      return;
    }
    fetchAttendees();
  }, [token, boothId, showAllAttendees]);

  const fetchAttendees = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/secure/attendees?showAll=${showAllAttendees}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch attendees');
      const result = await response.json();
      if (result.success && Array.isArray(result.data)) {
        setAttendees(result.data);
      } else {
        setAttendees([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('boothToken');
    localStorage.removeItem('boothId');
    localStorage.removeItem('staffName');
    navigate('/secure/login');
  };

  const filteredAttendees = attendees.filter(attendee => {
    const searchLower = searchQuery.toLowerCase();
    return (
      attendee.name?.toLowerCase().includes(searchLower) ||
      attendee.email?.toLowerCase().includes(searchLower) ||
      attendee.uniqueId?.toLowerCase().includes(searchLower)
    );
  });

  if (loading) return <div className="p-4">Loading...</div>;
  if (error) return <div className="p-4 text-red-600">Error: {error}</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex items-center justify-between bg-white/95 p-4 rounded-lg shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-medium text-[#0D3443]">Attendee List</h1>
            <button
              onClick={() => setShowAllAttendees(!showAllAttendees)}
              className={`px-4 py-2 text-sm rounded-md transition-colors ${
                showAllAttendees 
                  ? 'bg-[#0D3443] text-white hover:bg-[#0a2632]'
                  : 'bg-white text-[#0D3443] border border-[#0D3443] hover:bg-gray-50'
              }`}
            >
              {showAllAttendees ? 'Show Booth Attendees' : 'Show All Attendees'}
            </button>
          </div>
          <div className="text-sm text-[#00809B]">
            Found: {filteredAttendees.length} attendees
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <input
            type="text"
            placeholder="Search by name, email, or ID..."
            className="w-full p-4 pl-12 border rounded-lg bg-white/95 shadow-lg focus:ring-2 focus:ring-[#00809B] focus:border-[#00809B] focus:outline-none placeholder-gray-400 text-[#0D3443]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Button
            type="primary"
            size="large"
            style={{ marginLeft: 8, minWidth: 150 }}
            onClick={() => setModalVisible(true)}
          >
            + Add Attendee
          </Button>
          <div className="absolute left-4 top-1/2 -translate-y-1/2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
          </div>
        </div>
        <BoothAddAttendee
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          onSuccess={fetchAttendees}
        />
      </div>
      <div className="bg-white rounded-lg shadow-xl">
        <div className="overflow-hidden">
          <table className="min-w-full">
            <thead>
              <tr className="bg-[#0D3443]">
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredAttendees.map((attendee) => (
                <tr key={attendee.uniqueId} className="hover:bg-gray-50 transition-colors border-b">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="font-mono text-sm text-[#0D3443]">{attendee.uniqueId}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-[#0D3443]">{attendee.name}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-[#00809B] hover:underline cursor-pointer">{attendee.email}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-[#0D3443]">{attendee.company}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => navigate(`/secure/booth/attendee/${attendee.uniqueId}`)}
                      className="inline-flex items-center text-sm text-[#0D3443] hover:text-[#00809B] transition-colors"
                    >
                      <span>View Details</span>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}