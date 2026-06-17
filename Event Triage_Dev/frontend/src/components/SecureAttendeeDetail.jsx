// src/components/SecureAttendeeDetail.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getBoothName } from '../data/boothEnum';
import StaffPreparation from './StaffPreparation';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

const LABELS = {
  role: 'Role',
  reasons: 'Reasons for attending',
  issue_area: 'Issue area',
  issue_details: 'Issue details',
  csm_topics: 'CSM topics',
  csm_other_text: 'CSM other details',
  marketplaceAppsNote: 'Marketplace apps note',
  workflows_areas: 'Workflow areas',
  workflows_other_text: 'Workflow other details',
  efficiency_areas: 'Efficiency areas',
  efficiency_other_text: 'Efficiency other details',
  scheduling_focus_areas: 'Scheduling focus areas',
  scheduling_other_text: 'Scheduling other details',
  quoting_focus_areas: 'Quoting focus areas',
  quoting_other_text: 'Quoting other details',
  compliance_focus_areas: 'Compliance focus areas',
  compliance_other_text: 'Compliance other details',
  business_growth: 'Business growth',
  workforce_size: 'Workforce size',
  mobile_adoption: 'Mobile adoption',
  mobile_management_details: 'Mobile management details',
  efficiency_measurement: 'Efficiency measurement',
  growth_ambition: 'Growth ambition',
  operational_focus: 'Operational focus',
  invoicing_integration: 'Invoicing integration',
  accounts_package_name: 'Accounts package name',
  decision_making: 'Decision making',
};

export default function SecureAttendeeDetail() {
  const navigate = useNavigate();
  const { uniqueId } = useParams();

  // auth/session
  const boothId = localStorage.getItem('boothId');         // can be "6" or "Booth 6: …"
  const staffName = localStorage.getItem('staffName') || 'Booth User';
  const token = localStorage.getItem('boothToken') || localStorage.getItem('token');

  // derive a numeric and regex form for tolerant matching
  const boothNum = (boothId || '').match(/\d+/)?.[0] || null;
  const boothPrefixRe = boothNum ? new RegExp(`^\\s*Booth\\s*${boothNum}\\b`, 'i') : null;

  const isMyBoothVisit = (v) => {
    const b = String(v?.booth ?? '');
    if (!b) return false;
    if (boothNum) return b === boothId || b === boothNum || (boothPrefixRe && boothPrefixRe.test(b));
    return b === boothId;
  };

  const isMyBoothNote = (n) => {
    const t = String(n?.type ?? '');
    if (!t) return false;
    return t === String(boothId) || (boothNum && t === String(boothNum));
  };

  // ui state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attendee, setAttendee] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [tab, setTab] = useState('activity'); // 'activity' | 'qa'
  const [staffNotes, setStaffNotes] = useState({});

  useEffect(() => {
    // require booth auth for this page
    if (!token || !boothId) {
      navigate('/secure/login');
      return;
    }
    fetchAttendee();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, boothId, uniqueId]);

  async function fetchAttendee() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/secure/attendees/${encodeURIComponent(uniqueId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch attendee details (${res.status})`);
      }
      const json = await res.json();
      if (json.success && json.data) {
        setAttendee(json.data);
      } else {
        setAttendee(null);
      }
    } catch (e) {
      setError(e.message);
      setAttendee(null);
    } finally {
      setLoading(false);
    }
  }

  async function addVisit() {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/secure/attendees/${encodeURIComponent(uniqueId)}/visit`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        // booth comes from JWT; only send staff
        body: JSON.stringify({ staff: staffName }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success !== true) {
        throw new Error(json?.error || `Failed to record visit (${res.status})`);
      }
      await fetchAttendee();
    } catch (e) {
      setError(e.message);
    }
  }

  async function addNote() {
    setError(null);
    try {
      const text = noteText.trim();
      if (!text) return;

      const res = await fetch(`${API_BASE}/api/attendees/${encodeURIComponent(uniqueId)}/notes`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        // store the booth indicator in "type" so we can filter later
        body: JSON.stringify({ text, type: boothNum || String(boothId) }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success !== true) {
        throw new Error(json?.error || `Failed to add note (${res.status})`);
      }
      setNoteText('');
      await fetchAttendee();
    } catch (e) {
      setError(e.message);
    }
  }

  if (loading) return <div className="p-4">Loading...</div>;
  if (error) return <div className="p-4 text-red-600">Error: {error}</div>;
  if (!attendee) return <div className="p-4">No attendee found</div>;

  const myBoothVisits = (attendee.visits || []).filter(isMyBoothVisit);
  const canMarkVisited = myBoothVisits.length === 0;
  const myBoothNotes = (attendee.notes || []).filter(isMyBoothNote);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0D3443] to-[#00809B] pb-8">
      <div className="container mx-auto px-4 py-4">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => navigate('/secure/booth')}
              className="text-white hover:underline flex items-center text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z"
                  clipRule="evenodd"
                />
              </svg>
              Back to Attendees
            </button>
            <button
              onClick={() => navigate('/secure/booth?search=true')}
              className="bg-[#0D3443] text-white px-3 py-1.5 rounded hover:bg-[#0D3443]/90 flex items-center text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                  clipRule="evenodd"
                />
              </svg>
              Search All Attendees
            </button>
          </div>
          <h1 className="text-lg font-bold text-white">Attendee Details</h1>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 gap-3 text-sm mb-6 bg-gray-50 p-4 rounded-lg border border-gray-100">
            <Row label="Unique ID:">{attendee.uniqueId}</Row>
            <Row label="Created:">
              {attendee.createdAt ? new Date(attendee.createdAt).toLocaleString() : '-'}
            </Row>
            <Row label="Entry Type:">{attendee.entryType || 'questionnaire'}</Row>
            <Row label="Name:">{attendee.name || '-'}</Row>
            <Row label="Email:">{attendee.email || '-'}</Row>
            <Row label="Company:">{attendee.company || '-'}</Row>
            <Row label="Role:">{attendee.role || '-'}</Row>
          </div>

          <div className="inline-flex rounded-xl border overflow-hidden mb-4">
            <button
              className={`px-4 py-2 text-sm ${tab === 'activity' ? 'bg-[#0D3443] text-white' : 'bg-white text-[#0D3443]'}`}
              onClick={() => setTab('activity')}
            >
              Activity
            </button>
            <button
              className={`px-4 py-2 text-sm ${tab === 'qa' ? 'bg-[#0D3443] text-white' : 'bg-white text-[#0D3443]'}`}
              onClick={() => setTab('qa')}
            >
              Q&amp;A
            </button>
          </div>
        </div>

        {tab === 'activity' && (
          <>
            <div className="bg-[#0D3443] p-6 rounded-lg">
              {/* Recommended Booths */}
              <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                <h3 className="text-base font-semibold text-[#0D3443] mb-2">Recommended Booths</h3>
                <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
                  {attendee.result?.booths?.length > 0 ? (
                    <div className="space-y-1">
                      {attendee.result.booths.map((b) => (
                        <div key={b.id} className="flex items-center bg-white p-2 rounded border border-gray-200">
                          <span className="text-[#0D3443] text-sm">{getBoothName(b.id)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-500 text-sm">No booth recommendations available</span>
                  )}
                </div>
              </div>

              {/* Visit History */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-semibold text-[#0D3443]">Visit History</h2>
                  {canMarkVisited && (
                    <button
                      onClick={addVisit}
                      className="bg-[#0D3443] text-white px-3 py-1.5 rounded hover:bg-[#0D3443]/90 text-sm"
                    >
                      Mark visited
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {myBoothVisits
                    .sort((a, b) => new Date(a.at) - new Date(b.at))
                    .map((visit, idx) => (
                      <div key={idx} className="bg-gray-50 rounded-lg p-2 border border-gray-200">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-[#0D3443]">
                            {visit.staff
                              ? `${visit.staff} (${getBoothName(boothNum || boothId)})`
                              : getBoothName(boothNum || boothId)}
                          </span>
                          <span className="text-gray-600 text-xs">
                            {new Date(visit.at).toLocaleString()}
                          </span>
                        </div>
                        <div className="mt-3">
                          <StaffPreparation
                            attendeeId={attendee.uniqueId}
                            boothNumber={boothNum || boothId}
                            onNoteSaved={(note) => {
                              setStaffNotes((prev) => ({ ...prev, [boothNum || boothId]: note }));
                              fetchAttendee();
                            }}
                          />
                        </div>
                      </div>
                    ))}

                  {myBoothVisits.length === 0 && (
                    <p className="text-gray-500 bg-white p-4 rounded-lg">No visits recorded for this booth.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="bg-[#0D3443] p-6 rounded-lg mt-6">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h2 className="text-base font-semibold text-[#0D3443] mb-2">Notes</h2>

                <div className="space-y-2 mb-4">
                  {myBoothNotes.map((n, i) => (
                    <div key={i} className="bg-gray-50 rounded-lg p-2 border border-gray-200">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-[#0D3443]">
                          {`${getBoothName(boothNum || boothId)} · ${n.addedBy || staffName}`}
                        </span>
                        <span className="text-gray-600 text-xs">
                          {n.timestamp ? new Date(n.timestamp).toLocaleString() : ''}
                        </span>
                      </div>
                      <div className="mt-1 text-sm text-gray-700 bg-white p-2 rounded border border-gray-200">
                        {n.text}
                      </div>
                    </div>
                  ))}

                  {myBoothNotes.length === 0 && (
                    <p className="text-gray-500 text-sm bg-gray-50 p-2 rounded">
                      No notes added for this booth.
                    </p>
                  )}
                </div>

                <div className="bg-gray-50 rounded p-2 border border-gray-200">
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="w-full p-2 border border-gray-200 rounded mb-2 bg-white text-sm"
                    rows="2"
                    placeholder="Add a note..."
                  />
                  <button
                    onClick={addNote}
                    className="bg-[#0D3443] text-white px-4 py-1.5 rounded hover:bg-[#0D3443]/90 text-sm"
                    disabled={!noteText.trim()}
                  >
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'qa' && (
          <div className="bg-[#0D3443] p-6 rounded-lg">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="space-y-3 max-w-3xl">
                {Object.entries(LABELS).map(([key, label]) => {
                  let val = attendee[key];
                  if (Array.isArray(val)) val = val.join(', ');
                  if (val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) return null;
                  return (
                    <div key={key} className="flex text-sm border-b pb-2">
                      <span className="text-[#5F5F5E] font-medium w-64">{label}:</span>
                      <span className="text-[#0D3443] flex-1">{String(val)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center border-b border-gray-200 pb-2">
      <span className="text-[#5F5F5E] font-medium w-32">{label}</span>
      <span className="text-[#0D3443] flex-1">{children}</span>
    </div>
  );
}
