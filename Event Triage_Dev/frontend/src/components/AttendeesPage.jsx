// src/components/AttendeesPage.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AttendeeDetail from './AttendeeDetail.jsx';
import { getVisitStatus, STATUS_COLORS } from '../utils/visitStatus';
import JoblogicLogo from './JoblogicLogo.jsx';
import { authFetch } from '../utils/auth';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export default function AttendeesPage() {
  const { uniqueId: routeId } = useParams();
  const navigate = useNavigate();

  const [term, setTerm] = useState('');
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(routeId || null);
  const [status, setStatus] = useState('idle'); // idle | loading | ok | error
  const [err, setErr] = useState(null);
  const [pagination, setPagination] = useState({
    current: 1,
    total: 0,
    pages: 1,
    perPage: 10
  });
  
  const [showDirectEntry, setShowDirectEntry] = useState(false);
  const [newAttendee, setNewAttendee] = useState({ name: '', email: '', company: '' });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSearchPanel, setShowSearchPanel] = useState(true);
  
  const currentBooth = localStorage.getItem('boothId');
  const isBoothView = window.location.pathname.startsWith('/secure/booth');

  useEffect(() => { 
    loadRecent(1);
  }, []);
  
  useEffect(() => { 
    if (routeId) {
      setSelectedId(routeId);
      // Hide search panel in booth view when attendee is selected
      if (isBoothView) {
        setShowSearchPanel(false);
      }
    }
  }, [routeId, isBoothView]);

  async function loadRecent(page = 1) {
    setStatus('loading');
    setErr(null);
    try {
      let url = `${API_BASE}/api/attendees?page=${page}&limit=${pagination.perPage}`;

      const res = await authFetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json?.ok !== true || !Array.isArray(json?.data)) throw new Error('Unexpected response');
      setRows(json.data);
      setPagination({
        current: Math.max(Number(json.pagination?.current) || 1, 1),
        total: Math.max(Number(json.pagination?.total) || 0, 0),
        pages: Math.max(Number(json.pagination?.pages) || 1, 1),
        perPage: Math.max(Number(json.pagination?.perPage) || 10, 1)
      });
      setStatus('ok');
    } catch (e) {
      setRows([]);
      setErr(e.message);
      setStatus('error');
    }
  }

  async function doSearch(page = 1) {
    const q = term.trim();
    if (!q) return loadRecent(page);
    setStatus('loading');
    setErr(null);
    try {
      let url = `${API_BASE}/api/attendees?search=${encodeURIComponent(q)}&page=${page}&limit=${pagination.perPage}`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json?.ok !== true || !Array.isArray(json?.data)) throw new Error('Unexpected response');
      setRows(json.data);
      setPagination({
        current: Math.max(Number(json.pagination?.current) || 1, 1),
        total: Math.max(Number(json.pagination?.total) || 0, 0),
        pages: Math.max(Number(json.pagination?.pages) || 1, 1),
        perPage: Math.max(Number(json.pagination?.perPage) || 10, 1)
      });
      setStatus('ok');
    } catch (e) {
      setRows([]);
      setErr(e.message);
      setStatus('error');
    }
  }

  function onView(id) {
    setSelectedId(id);
    // Hide search panel in booth view when selecting an attendee
    if (isBoothView) {
      setShowSearchPanel(false);
      navigate(`/secure/booth/attendee/${id}`, { replace: true });
    } else {
      navigate(`/admin/attendees/${id}`, { replace: false });
    }
  }

  const handleDirectEntry = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      if (!newAttendee.name?.trim() || !newAttendee.email?.trim()) {
        setFormError('Name and email are required');
        setIsSubmitting(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newAttendee.email)) {
        setFormError('Please enter a valid email address');
        setIsSubmitting(false);
        return;
      }

      const res = await fetch(`${API_BASE}/api/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendee: {
            name: newAttendee.name.trim(),
            email: newAttendee.email.toLowerCase().trim(),
            company: newAttendee.company?.trim() || '',
            consent: true
          },
          entryType: 'direct'
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.error || 'Failed to create attendee');
        setIsSubmitting(false);
        return;
      }

      setNewAttendee({ name: '', email: '', company: '' });
      setShowDirectEntry(false);
      loadRecent();
      setIsSubmitting(false);

    } catch (error) {
      setFormError('An unexpected error occurred');
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`p-6 max-w-[1800px] mx-auto ${isBoothView ? '' : 'grid grid-cols-1 xl:grid-cols-[1fr,auto] gap-6'}`}>
      {isBoothView && selectedId && !showSearchPanel ? (
        // Booth View - Attendee Detail Mode
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-32">
                <JoblogicLogo />
              </div>
            </div>
            <button
              onClick={() => setShowSearchPanel(true)}
              className="bg-[#0D3443] text-white px-4 py-2 rounded-md hover:bg-[#0B2B37] transition-colors text-sm font-medium"
            >
              Search All Attendees
            </button>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6">
            <AttendeeDetail uniqueId={selectedId} />
          </div>
        </div>
      ) : (
        // Search Mode (Both Admin and Booth)
        <div className={`bg-white rounded-lg border p-4 ${!isBoothView ? 'min-h-[800px]' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              {isBoothView && (
                <div className="w-32">
                  <JoblogicLogo />
                </div>
              )}
              <h2 className="text-lg font-semibold text-[#0D3443]">
                Search Attendees
              </h2>
            </div>
            {isBoothView && showSearchPanel && selectedId && (
              <button
                onClick={() => setShowSearchPanel(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>

          <div>


            <div className="flex flex-wrap items-center gap-2 mb-4">
              <div className="flex-1 min-w-[280px] max-w-[400px]">
                <input
                  className="border rounded-md p-2 w-full text-sm shadow-sm focus:ring-1 focus:ring-[#0D3443]/20 focus:border-[#0D3443] transition-shadow"
                  placeholder="Search name, email, or uniqueId"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                />
              </div>
              <div className="flex gap-2 items-center">
                <button
                  onClick={() => doSearch()}
                  className="bg-[#0D3443] text-white px-4 py-2 rounded-md hover:bg-[#0B2B37] transition-colors text-sm font-medium min-w-[90px]"
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? 'Searching…' : 'Search'}
                </button>
                <button
                  onClick={() => loadRecent()}
                  className="border border-[#0D3443] text-[#0D3443] px-3 py-2 rounded-md hover:bg-gray-50 transition-colors text-sm font-medium"
                  disabled={status === 'loading'}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                  </svg>
                </button>
                <button
                  onClick={() => setShowDirectEntry(true)}
                  className="bg-[#0D3443] text-white px-4 py-2 rounded-md hover:bg-[#0B2B37] transition-colors text-sm font-medium flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Add
                </button>
              </div>
            </div>

            {status === 'error' && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
                Error: {err}
              </div>
            )}

            <div className="border rounded-lg overflow-x-auto shadow-sm">
              <table className="min-w-full text-sm divide-y divide-gray-200">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="px-4 py-3 w-40 text-[#0D3443] font-semibold">Unique ID</th>
                    <th className="px-4 py-3 w-48 text-[#0D3443] font-semibold">Name</th>
                    <th className="px-4 py-3 w-64 text-[#0D3443] font-semibold">Email</th>
                    <th className="px-4 py-3 w-48 text-[#0D3443] font-semibold">Company</th>
                    <th className="px-4 py-3 w-32 text-[#0D3443] font-semibold">Status</th>
                    <th className="px-4 py-3 w-24 text-center text-[#0D3443] font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {rows.length === 0 && status === 'ok' && (
                    <tr><td className="px-4 py-4 text-[#5F5F5E] text-center" colSpan={6}>No results found</td></tr>
                  )}
                  {rows.map((r) => (
                    <tr key={r._id || r.uniqueId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-sm truncate">{r.uniqueId}</td>
                      <td className="px-4 py-3 text-sm truncate font-medium text-[#0D3443]">{r.name || '-'}</td>
                      <td className="px-4 py-3 text-sm truncate">{r.email || '-'}</td>
                      <td className="px-4 py-3 text-sm truncate">{r.company || '-'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-3 py-1 rounded-md text-sm font-medium ${STATUS_COLORS[getVisitStatus(r)]}`}>
                          {getVisitStatus(r) === 'completed' && 'Completed'}
                          {getVisitStatus(r) === 'partial' && 'Partial'}
                          {getVisitStatus(r) === 'not_started' && 'Not Visited'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          className="inline-flex items-center justify-center text-white bg-[#0D3443] rounded-md px-4 py-1.5 text-sm font-medium hover:bg-[#0B2B37] transition-colors"
                          onClick={() => onView(r.uniqueId)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                  {status === 'loading' && (
                    <tr><td className="px-3 py-3 text-[#5F5F5E]" colSpan={6}>Loading…</td></tr>
                  )}
                </tbody>
              </table>
              
              {/* Pagination Controls */}
              {rows.length > 0 && (
                <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t">
                  <div className="flex-1 text-sm text-gray-700">
                    Showing {pagination?.total > 0 ? ((pagination?.current - 1) * (pagination?.perPage || 10)) + 1 : 0} to {Math.min((pagination?.current || 1) * (pagination?.perPage || 10), pagination?.total || 0)} of {pagination?.total || 0} results
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => (pagination?.current || 1) > 1 && (term ? doSearch((pagination?.current || 1) - 1) : loadRecent((pagination?.current || 1) - 1))}
                      disabled={(pagination?.current || 1) === 1 || status === 'loading'}
                      className={`px-3 py-1 rounded ${
                        (pagination?.current || 1) === 1 || status === 'loading'
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-[#0D3443] text-white hover:bg-[#0B2B37]'
                      }`}
                    >
                      Previous
                    </button>
                    {[...Array(pagination?.pages || 1)].map((_, i) => (
                      <button
                        key={i + 1}
                        onClick={() => term ? doSearch(i + 1) : loadRecent(i + 1)}
                        disabled={status === 'loading'}
                        className={`px-3 py-1 rounded ${
                          (pagination?.current || 1) === i + 1
                            ? 'bg-[#0D3443] text-white'
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                    <button
                      onClick={() => (pagination?.current || 1) < (pagination?.pages || 1) && (term ? doSearch((pagination?.current || 1) + 1) : loadRecent((pagination?.current || 1) + 1))}
                      disabled={(pagination?.current || 1) === (pagination?.pages || 1) || status === 'loading'}
                      className={`px-3 py-1 rounded ${
                        (pagination?.current || 1) === (pagination?.pages || 1) || status === 'loading'
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-[#0D3443] text-white hover:bg-[#0B2B37]'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Right: detail - Only show in Admin view */}
      {!isBoothView && (
        <div className="xl:col-span-1 min-w-[480px] max-w-[600px]">
          <div className="sticky top-6">
            <AttendeeDetail uniqueId={selectedId} />
          </div>
        </div>
      )}

      {/* Direct Entry Modal */}
      {showDirectEntry && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold text-[#0D3443] mb-4">Add New Attendee</h3>
            
            {formError && (
              <div className="p-3 mb-4 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm">
                {formError}
              </div>
            )}

            <form onSubmit={handleDirectEntry} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  type="text"
                  placeholder="Full Name"
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#0D3443]/20 focus:border-[#0D3443]"
                  value={newAttendee.name}
                  onChange={e => setNewAttendee(s => ({...s, name: e.target.value}))}
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input
                  type="email"
                  placeholder="email@example.com"
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#0D3443]/20 focus:border-[#0D3443]"
                  value={newAttendee.email}
                  onChange={e => setNewAttendee(s => ({...s, email: e.target.value}))}
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                <input
                  type="text"
                  placeholder="Company Name (Optional)"
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-[#0D3443]/20 focus:border-[#0D3443]"
                  value={newAttendee.company}
                  onChange={e => setNewAttendee(s => ({...s, company: e.target.value}))}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDirectEntry(false);
                    setFormError('');
                    setNewAttendee({ name: '', email: '', company: '' });
                  }}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`px-4 py-2 rounded-lg text-white ${
                    isSubmitting ? 'bg-gray-400' : 'bg-[#0D3443] hover:bg-[#0B2B37]'
                  } transition-colors`}
                >
                  {isSubmitting ? 'Adding...' : 'Add Attendee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}