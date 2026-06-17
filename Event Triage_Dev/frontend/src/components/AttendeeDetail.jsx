// src/components/AttendeeDetail.jsx
import React, { useState, useEffect } from 'react';
import { BoothEnum, getBoothName, sortBooths } from '../data/boothEnum';
import StaffPreparation from './StaffPreparation';
import { getVisitStatus, STATUS_COLORS, STATUS_LABELS } from '../utils/visitStatus';
import { authFetch } from '../utils/auth';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

// Helper function to get all available booths
const getAllBooths = (doc) => {
  const booths = new Set();
  
  // Get booths from result.booths array
  if (doc?.result?.booths) {
    doc.result.booths.forEach(b => booths.add(typeof b === 'object' ? b.booth : b));
  }
  
  // Add primaryBooth
  if (doc?.result?.primaryBooth) {
    booths.add(doc.result.primaryBooth);
  }
  
  // Add booths from root level
  if (doc?.booths) {
    const boothArray = Array.isArray(doc.booths) ? doc.booths : [doc.booths];
    boothArray.forEach(b => booths.add(typeof b === 'object' ? b.booth : b));
  }

  return Array.from(booths);
};

const formatDateTime = (timestamp) => {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Helper function to get all available booth numbers
const getAllAvailableBooths = () => {
  // Add all possible booth numbers here
  return [1, 2, 3, 4, 5, 6];
};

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

export default function AttendeeDetail({ uniqueId }) {
  const [tab, setTab] = useState('qa'); // activity | qa
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);
  const [doc, setDoc] = useState(null);
  const [relevantBooths, setRelevantBooths] = useState([]);
  const [staffNotes, setStaffNotes] = useState({});

  useEffect(() => {
    if (uniqueId) fetchDoc(uniqueId);
    else { setDoc(null); setErr(null); }
  }, [uniqueId]);

  useEffect(() => {
    if (doc) {
      // Show all available booths for everyone
      setRelevantBooths(getAllAvailableBooths());
    }
  }, [doc]);

  async function fetchDoc(id) {
    try {
      setLoading(true); setErr(null);
      const res = await authFetch(`${API_BASE}/api/attendees/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json?.ok !== true) throw new Error(json?.error || 'Load failed');
      setDoc(json.data);
    } catch (e) {
      setErr(e.message); setDoc(null);
    } finally {
      setLoading(false);
    }
  }

 async function addVisit(booth, staff) {
  try {
    const uid = uniqueId?.toString().trim();
    if (!uid) throw new Error('No uniqueId set');

    const now = new Date();
    const payload = { booth, staff };

    const res = await authFetch(`${API_BASE}/api/attendees/${encodeURIComponent(uid)}/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(`Add visit failed (${res.status}): ${msg}`);
    }

    // Update local state immediately
    setDoc(prevDoc => ({
      ...prevDoc,
      visits: [...(prevDoc.visits || []), { booth, staff, at: now }]
    }));

    // Clear visit input
    setVisit({ booth: '', staff: '' });
  } catch (error) {
    setErr(error.message);
  }
}

async function addNote(booth, staff, text) {
  try {
    const uid = uniqueId?.toString().trim();
    if (!uid) throw new Error('No uniqueId set');
    if (!text || !text.trim()) throw new Error('Note text is required');
    if (!booth) throw new Error('Please select a booth');

    // Format text to include booth and staff context
    const noteText = `[${getBoothName(booth)}] ${text.trim()}${staff ? ` - by ${staff}` : ''}`;

    // Match the backend's expected format
    const payload = { 
      text: text.trim(),
      type: booth.toString() // Store booth as type for filtering
    };

    const res = await authFetch(`${API_BASE}/api/attendees/${encodeURIComponent(uid)}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ error: 'Failed to add note' }));
      throw new Error(errorData.error || `Add note failed (${res.status})`);
    }

    const { note } = await res.json();

    // Update local state with the server response
    setDoc(prevDoc => {
      const updatedDoc = {
        ...prevDoc,
        notes: [
          ...(prevDoc.notes || []),
          { 
            booth,
            staff,
            text: text.trim(),
            at: note.timestamp,
            _id: note._id,
            addedBy: note.addedBy
          }
        ]
      };
      return updatedDoc;
    });

    // Clear note input
    setNote({ booth: '', staff: '', text: '' });

    // Show success message
    setErr(null);
  } catch (error) {
    setErr(error.message);
  }
}
  const [visit, setVisit] = useState({ booth: '', staff: '' });
  const [note, setNote] = useState({ booth: '', staff: '', text: '' });

  return (
    <div className="bg-white rounded-lg border p-6 shadow-sm min-h-[800px]">
      <h2 className="text-xl font-semibold text-[#0D3443] mb-6">Attendee Detail</h2>

      {!uniqueId && <p className="text-[#5F5F5E] text-base">Select a row to view details and record activity.</p>}
      {loading && <p className="text-[#5F5F5E]">Loading attendee…</p>}
      {err && <p className="text-red-600">Error: {err}</p>}

      {doc && !loading && (
        <>
          {/* Visit Status */}
          <div className="mb-4">
            <span className={`px-2 py-1 rounded-full text-sm ${STATUS_COLORS[getVisitStatus(doc)]}`}>
              {STATUS_LABELS[getVisitStatus(doc)]}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 text-sm mb-6 bg-gray-50 p-4 rounded-lg border border-gray-100">
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Unique ID:</span>
              <span className="font-mono text-[#0D3443]">{doc.uniqueId}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Created:</span>
              <span className="text-[#0D3443]">{doc.createdAt ? new Date(doc.createdAt).toLocaleString() : '-'}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Entry Type:</span>
              <span className="text-[#0D3443] capitalize">{doc.entryType || 'questionnaire'}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Name:</span>
              <span className="text-[#0D3443]">{doc.name || '-'}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Email:</span>
              <span className="text-[#0D3443]">{doc.email || '-'}</span>
            </div>
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-[#5F5F5E] font-medium">Company:</span>
              <span className="text-[#0D3443]">{doc.company || '-'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#5F5F5E] font-medium">Role:</span>
              <span className="text-[#0D3443]">{doc.role || '-'}</span>
            </div>
          </div>

          {/* Tabs */}
          <div className="inline-flex rounded-xl border overflow-hidden mb-4">
            <button className={`px-4 py-2 text-sm ${tab==='activity'?'bg-[#0D3443] text-white':'bg-white text-[#0D3443]'}`} onClick={()=>setTab('activity')}>Activity</button>
            <button className={`px-4 py-2 text-sm ${tab==='qa'?'bg-[#0D3443] text-white':'bg-white text-[#0D3443]'}`} onClick={()=>setTab('qa')}>Q&amp;A</button>
          </div>

          {tab === 'activity' && (
            <div className="space-y-6">
              {/* Visits */}
              <div>
                {/* Recommended Booths Section */}
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 mb-4">
                  <h3 className="font-medium text-[#0D3443] mb-2">Recommended Booths</h3>
                  {doc.result?.booths?.length > 0 ? (
                    <div className="space-y-1 text-sm">
                      {sortBooths(doc.result.booths).map(b => (
                        <div key={b.id} className="flex items-center">
                          <span className="text-[#0D3443]">• {getBoothName(b.id)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-500 text-sm">No booth recommendations available</span>
                  )}
                </div>

                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-medium text-[#0D3443]">Booth Visits</h3>
                  <div className="text-sm px-3 py-2">
                    <span className="text-gray-500 italic">You can visit any booth from the list below</span>
                  </div>
                </div>

                <div className="space-y-2 mb-3">
                  {sortBooths(doc.visits || []).map((v, i) => (
                    <div key={i} className="flex flex-col text-sm border-b pb-2">
                      <div className="flex justify-between mb-1">
                        <span>
                          {getBoothName(v.booth)} 
                          {v.staff ? ` · ${v.staff}` : ''}
                        </span>
                        <span className="text-[#5F5F5E]">{formatDateTime(v.at)}</span>
                      </div>
                      <div className="ml-4">
                        <StaffPreparation 
                          attendeeId={uniqueId}
                          boothNumber={v.booth}
                          onNoteSaved={(note) => {
                            setStaffNotes(prev => ({
                              ...prev,
                              [v.booth]: note
                            }));
                            fetchDoc(uniqueId);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {(!doc.visits || doc.visits.length === 0) && (
                    <div className="text-sm text-[#5F5F5E]">No visits recorded.</div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="relative">
                    <select 
                      className="border rounded-lg p-2 text-sm w-full"
                      value={visit.booth} 
                      onChange={(e)=>setVisit(s=>({...s,booth:e.target.value}))}
                    >
                      <option value="">Select a booth to visit</option>
                      {sortBooths(relevantBooths).map(boothNumber => {
                        const isRecommended = doc.result?.booths?.some(b => b.id === boothNumber);
                        return (
                          <option key={boothNumber} value={boothNumber}>
                            {getBoothName(boothNumber)} {isRecommended ? '(Recommended)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <input 
                    className="border rounded-lg p-2 text-sm" 
                    placeholder="Staff" 
                    value={visit.staff} 
                    onChange={(e)=>setVisit(s=>({...s,staff:e.target.value}))}
                  />
                  <button 
                    className="bg-[#0D3443] text-white rounded-lg text-sm px-3" 
                    onClick={async (e)=>{
                      e.preventDefault();
                      if(visit.booth) {
                        await addVisit(visit.booth, visit.staff);
                      }
                    }}
                  >
                    Add Visit
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div>
                <h3 className="font-medium text-[#0D3443] mb-2">Notes</h3>
                <div className="space-y-2 mb-3">
                  {sortBooths(doc.notes || []).map((n, i) => (
                    <div key={i} className="border rounded-lg p-2 text-sm">
                      <div className="flex justify-between">
                        <span>{n.booth ? `${getBoothName(n.booth)} · ` : ''}{n.staff || ''}</span>
                        <span className="text-[#5F5F5E]">{n.at ? new Date(n.at).toLocaleTimeString() : ''}</span>
                      </div>
                      <div className="mt-1">{n.text}</div>
                    </div>
                  ))}
                  {(!doc.notes || doc.notes.length === 0) && (
                    <div className="text-sm text-[#5F5F5E]">No notes yet.</div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="relative">
                    <select 
                      className="border rounded-lg p-2 text-sm w-full"
                      value={note.booth} 
                      onChange={(e)=>setNote(s=>({...s,booth:e.target.value}))}
                    >
                      <option value="">Select a booth for notes</option>
                      {relevantBooths.map(boothNumber => {
                        const isRecommended = doc.result?.booths?.some(b => b.id === boothNumber);
                        return (
                          <option key={boothNumber} value={boothNumber}>
                            {getBoothName(boothNumber)} {isRecommended ? '(Recommended)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <input 
                    className="border rounded-lg p-2 text-sm" 
                    placeholder="Staff" 
                    value={note.staff} 
                    onChange={(e)=>setNote(s=>({...s,staff:e.target.value}))}
                  />
                  <textarea 
                    className="border rounded-lg p-2 col-span-3 text-sm" 
                    rows={3} 
                    placeholder="Add note" 
                    value={note.text} 
                    onChange={(e)=>setNote(s=>({...s,text:e.target.value}))}
                  />
                  <div />
                  <div />
                  <button 
                    className="bg-[#0D3443] text-white rounded-lg text-sm px-3 py-2" 
                    onClick={async (e) => {
                      e.preventDefault();
                      setErr(null); // Clear any previous errors
                      
                      if (!note.booth) {
                        setErr('Please select a booth');
                        return;
                      }
                      
                      if (!note.text?.trim()) {
                        setErr('Please enter a note');
                        return;
                      }
                      
                      await addNote(note.booth, note.staff, note.text);
                      await fetchDoc(uniqueId);
                    }}
                  >
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'qa' && (
            <div className="space-y-3">
              {Object.entries(LABELS).map(([key, label]) => {
                let val = doc[key];
                if (Array.isArray(val)) val = val.join(', ');
                if (val === undefined || val === '' || (Array.isArray(val) && val.length === 0)) return null;
                return (
                  <div key={key} className="flex justify-between text-sm border-b pb-1">
                    <span className="text-[#5F5F5E]">{label}</span>
                    <span className="ml-4 text-right">{String(val)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
