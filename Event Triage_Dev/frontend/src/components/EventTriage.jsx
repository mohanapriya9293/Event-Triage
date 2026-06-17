// src/components/EventTriage.jsx
import { useEffect, useRef, useState } from 'react';
import {
  Q0, Q1, Spokes,
  BusinessOwnerFlow, BusinessOwnerSpokes,
  OperationsManagerFlow, ContractsManagerFlow, FinanceManagerFlow
} from '../data/eventFlow';
import RecommendationModal, { LS_ATTENDEE_KEY, LS_RECOMMENDATION_KEY } from './RecommendationModal';
import BackgroundWatermark from './BackgroundWatermark';
import JoblogicLogo from './JoblogicLogo';
import { getRecommendation } from '../utils/eventRouter';
import { useNavigate } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';
const SESSION_CREATE_LOCK = 'jl_triage_create_lock'; // per-tab lock

// normalize API responses to a UID
const pickUID = (json) =>
  json?.data?.uniqueId || json?.data?.id || json?.uniqueId || json?.id || null;

// optional idempotency key based on email (safe even if backend ignores it)
const idemKeyFromEmail = (email) => (email || '').trim().toLowerCase();

export default function EventTriage() {
  const nav = useNavigate();

  // ui/data
  const [state, setState] = useState({ status: 'loading', msg: '' }); // loading | ready | error
  const [uniqueId, setUniqueId] = useState(null);
  const [attendee, setAttendee] = useState(null);
  const [answers, setAnswers] = useState({ 
    reason: [], 
    role: null 
  });
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // StrictMode guard so our init effect runs ONLY once
  const bootOnce = useRef(false);

  useEffect(() => {
    if (bootOnce.current) return;
    bootOnce.current = true;

    let canceled = false;

    const init = async () => {
      // 1) read attendee from localStorage
      let raw = null;
      try { raw = localStorage.getItem(LS_ATTENDEE_KEY); } catch {}
      if (!raw) {
        setState({ status: 'error', msg: 'No attendee found. Please go back and start again.' });
        return;
      }

      let parsed;
      try { parsed = JSON.parse(raw); } catch {
        setState({ status: 'error', msg: 'Corrupted attendee data. Please restart.' });
        return;
      }
      setAttendee(parsed);
      
      // Make sure we set the role from stored attendee data
      if (parsed.role) {
        setAnswers(prev => ({ ...prev, role: parsed.role }));
      }

      // Only restore previous recommendation if user came back to the page
      try {
        if (window.location.search.includes('showRecommendation=true')) {
          const storedRec = localStorage.getItem(LS_RECOMMENDATION_KEY);
          if (storedRec) {
            const recData = JSON.parse(storedRec);
            // Only restore if it's for the same user
            if (recData.uniqueId === parsed.uniqueId) {
              setResult(recData.recommendation);
              setShowModal(true);
            }
          }
        }
      } catch (err) {
        console.warn("Failed to restore previous recommendation", err);
      }

      // 2) Already have a UID → ready
      if (parsed?.uniqueId) {
        if (!canceled) {
          setUniqueId(parsed.uniqueId);
          setState({ status: 'ready', msg: '' });
        }
        return;
      }

      // 3) No UID yet → create ONCE (guarded with session lock to beat StrictMode double-call)
      if (sessionStorage.getItem(SESSION_CREATE_LOCK) === '1') {
        // Another run (or tab) is creating; wait briefly for it to complete
        const started = Date.now();
        while (Date.now() - started < 3000) {
          await new Promise(r => setTimeout(r, 120));
          const refreshed = JSON.parse(localStorage.getItem(LS_ATTENDEE_KEY) || 'null');
          if (refreshed?.uniqueId) {
            if (canceled) return;
            setAttendee(refreshed);
            setUniqueId(refreshed.uniqueId);
            setState({ status: 'ready', msg: '' });
            return;
          }
        }
        // lock didn't produce a uid → fall through and try ourselves
      }

      sessionStorage.setItem(SESSION_CREATE_LOCK, '1');
      try {
        const res = await fetch(`${API_BASE}/api/triage`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // helps if backend supports idempotency; harmless if not
            'Idempotency-Key': idemKeyFromEmail(parsed?.email) || undefined,
          },
          body: JSON.stringify({
            attendee: {
              name: parsed?.name,
              email: parsed?.email,
              company: parsed?.company,
              consent: parsed?.consent ?? true,
            },
            userAgent: navigator.userAgent,
          }),
        });

        const json = await res.json().catch(() => ({}));
        const uid = pickUID(json);

        if (!res.ok || !uid) {
          setState({ status: 'error', msg: 'Could not start questionnaire. Please go back and try again.' });
          return;
        }

        const next = { ...parsed, uniqueId: uid };
        localStorage.setItem(LS_ATTENDEE_KEY, JSON.stringify(next));

        if (!canceled) {
          setAttendee(next);
          setUniqueId(uid);
          setState({ status: 'ready', msg: '' });
        }
      } catch (e) {
        if (!canceled) setState({ status: 'error', msg: 'Network error. Please retry from the start.' });
      } finally {
        sessionStorage.removeItem(SESSION_CREATE_LOCK);
      }
    };

    init();
    return () => { canceled = true; };
  }, [nav]);

  // ---------- helpers ----------
  const updateAnswer = (key, value) => setAnswers(prev => ({ ...prev, [key]: value }));
  const toggleMulti = (key, val) => {
    setAnswers(prev => {
      const curr = Array.isArray(prev[key]) ? prev[key] : [];
      const has = curr.includes(val);
      return { ...prev, [key]: has ? curr.filter(v => v !== val) : [...curr, val] };
    });
  };
  const toggleReason = (val) => {
    setAnswers(prev => {
      const has = prev.reason.includes(val);
      const reason = has ? prev.reason.filter(v => v !== val) : [...prev.reason, val];
      const next = { ...prev, reason };
      if (!reason.includes('discuss_issue')) {
        delete next.issue_area; delete next.issue_details;
        if (prev.issue_area === 'scheduling') {
          delete next.scheduling_focus_areas; delete next.scheduling_other_text;
        }
      }
      if (!reason.includes('meet_csm')) {
        delete next.csm_topics; delete next.csm_other_text; delete next.marketplaceAppsNote;
      }
      if (!reason.includes('streamline_workflows')) {
        delete next.workflows_areas; delete next.workflows_other_text;
        if (Array.isArray(prev.workflows_areas) && prev.workflows_areas.includes('scheduling')) {
          delete next.scheduling_focus_areas; delete next.scheduling_other_text;
        }
      }
      if (!reason.includes('discuss_efficiency_gains')) {
        delete next.efficiency_areas; delete next.efficiency_other_text;
      }
      return next;
    });
  };

  // ---------- submit ----------
  const onSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Validation
    if (!answers.reason || answers.reason.length === 0) {
      alert('Please select at least one reason');
      setIsSubmitting(false);
      return;
    }

    try {
      // Generate recommendation
      const rec = getRecommendation(answers);
      
      // Store recommendation in local storage first
      try {
        localStorage.setItem(LS_RECOMMENDATION_KEY, JSON.stringify({
          uniqueId,
          recommendation: rec,
          timestamp: Date.now()
        }));
      } catch {} // Ignore storage errors
      
      // Optimistic UI update
      setResult(rec);
      setShowModal(true);
      
      // Save to server
      const res = await fetch(`${API_BASE}/api/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          uniqueId, 
          ...answers, 
          result: rec, 
          userAgent: navigator.userAgent 
        }),
      });

      const json = await res.json();
      if (!json.ok) {
        console.warn('Triage update failed:', json.error);
      }

    } catch (err) {
      console.error('Form submission error:', err);
      alert('There was an error processing your submission. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------- render guards ----------
  if (state.status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 relative">
        <BackgroundWatermark />
        <div className="max-w-3xl mx-auto p-6 relative z-10 text-[#5F5F5E]">
          Loading…
        </div>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 relative">
        <BackgroundWatermark />
        <div className="max-w-3xl mx-auto p-6 relative z-10">
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-800">
            {state.msg}
          </div>
          <div className="mt-4">
            <button
              className="rounded-xl border px-4 py-2"
              onClick={() => nav('/')}
            >
              Go back to start
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- questionnaire (ready) ----------
  const isBusinessOwner = answers.role === 'business_owner';
  const isOperationsManager = answers.role === 'ops';
  const isContractsManager = answers.role === 'contracts';
  const isFinanceManager = answers.role === 'finance';

  const showIssueSpoke = answers.reason.includes('discuss_issue');
  const showCsmSpoke = answers.reason.includes('meet_team');
  const showWorkflowsSpoke = answers.reason.includes('streamline_workflows');
  const showEfficiencySpoke = answers.reason.includes('discuss_efficiency_gains');

  const showSchedulingSub =
    answers.issue_area === 'scheduling' ||
    (Array.isArray(answers.workflows_areas) && answers.workflows_areas.includes('scheduling'));

  const showQuotingSub =
    answers.issue_area === 'quotes' ||
    (Array.isArray(answers.workflows_areas) && answers.workflows_areas.includes('quotes')) ||
    (Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.includes('quoting'));

  const showComplianceSub =
    answers.issue_area === 'compliance' ||
    (Array.isArray(answers.workflows_areas) && answers.workflows_areas.includes('compliance')) ||
    (Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.includes('compliance'));

  return (
    <div className="min-h-screen bg-gray-50 relative">
      <BackgroundWatermark />
      <div className="max-w-3xl mx-auto p-6 relative z-10">
        <header className="bg-white shadow-sm rounded-xl mb-6 p-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <JoblogicLogo />
            <div className="flex-1">
              <h1 className="text-2xl font-semibold text-[#1C7B7B] mb-1">Shape your day</h1>
              <div className="text-sm text-[#5F5F5E]">
                Unique ID: <span className="font-mono">{uniqueId}</span>
              </div>
            </div>
          </div>
        </header>

        <form onSubmit={onSubmit} className="space-y-6">
          {/* Main Reason */}
          <section className="rounded-2xl border p-5 shadow-sm bg-white">
            <h2 className="text-lg font-medium mb-3">{Q1.label}</h2>
            <div className="flex flex-col gap-2">
              {Q1.options.map(opt => (
                <label key={opt.value} className="inline-flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={answers.reason.includes(opt.value)}
                    onChange={() => toggleReason(opt.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Spokes */}
          {showIssueSpoke && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Tell us a bit more</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">What is your issue regarding?</label>
                <select
                  className="border rounded-lg p-2 w-full"
                  value={answers.issue_area || ''}
                  onChange={(e) => setAnswers(prev => ({ ...prev, issue_area: e.target.value }))}
                >
                  <option value="">Select an area…</option>
                  {Spokes.issue.questions[0].options.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-2 font-medium">Please describe your issue</label>
                <textarea
                  className="border rounded-lg p-2 w-full"
                  rows={4}
                  value={answers.issue_details || ''}
                  onChange={(e) => setAnswers(prev => ({ ...prev, issue_details: e.target.value }))}
                  placeholder="e.g., 'Scheduling doesn't show enough days/engineers'"
                />
              </div>
            </section>
          )}

          {showCsmSpoke && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Great, we can't wait to talk with you</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">What would you like to discuss?</label>
                <div className="flex flex-col gap-2">
                  {Spokes.csm.questions[0].options.map(opt => (
                    <label key={opt.value} className="inline-flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={(answers.csm_topics || []).includes(opt.value)}
                        onChange={() => {
                          setAnswers(prev => {
                            const curr = prev.csm_topics || [];
                            const has = curr.includes(opt.value);
                            return { ...prev, csm_topics: has ? curr.filter(v => v !== opt.value) : [...curr, opt.value] };
                          });
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {(answers.csm_topics || []).includes('other') && (
                <div>
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.csm_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, csm_other_text: e.target.value }))}
                  />
                </div>
              )}
              {(answers.csm_topics || []).includes('marketplace') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Which apps?</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.marketplaceAppsNote || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, marketplaceAppsNote: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {answers.reason.includes('streamline_workflows') && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Which areas would you like to streamline?</h3>
              <div className="flex flex-col gap-2">
                {Spokes.workflows.questions[0].options.map(opt => (
                  <label key={opt.value} className="inline-flex items-center gap-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={Array.isArray(answers.workflows_areas) ? answers.workflows_areas.includes(opt.value) : false}
                      onChange={() => toggleMulti('workflows_areas', opt.value)}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
              {Array.isArray(answers.workflows_areas) && answers.workflows_areas.includes('other') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.workflows_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, workflows_other_text: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {showEfficiencySpoke && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Efficiency Gains</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">{Spokes.efficiency_gains.questions[0].label}</label>
                <div className="flex flex-col gap-2">
                  {Spokes.efficiency_gains.questions[0].options.map(opt => (
                    <label key={opt.value} className="inline-flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={Array.isArray(answers.efficiency_areas) ? answers.efficiency_areas.includes(opt.value) : false}
                        onChange={() => toggleMulti('efficiency_areas', opt.value)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {Array.isArray(answers.efficiency_areas) && answers.efficiency_areas.includes('other') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.efficiency_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, efficiency_other_text: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {showSchedulingSub && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Scheduling Details</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">{Spokes.scheduling_details.questions[0].label}</label>
                <div className="flex flex-col gap-2">
                  {Spokes.scheduling_details.questions[0].options.map(opt => (
                    <label key={opt.value} className="inline-flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={Array.isArray(answers.scheduling_focus_areas) ? answers.scheduling_focus_areas.includes(opt.value) : false}
                        onChange={() => toggleMulti('scheduling_focus_areas', opt.value)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {Array.isArray(answers.scheduling_focus_areas) && answers.scheduling_focus_areas.includes('other') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.scheduling_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, scheduling_other_text: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {showQuotingSub && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Quoting Details</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">{Spokes.quoting_details.questions[0].label}</label>
                <div className="flex flex-col gap-2">
                  {Spokes.quoting_details.questions[0].options.map(opt => (
                    <label key={opt.value} className="inline-flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={Array.isArray(answers.quoting_focus_areas) ? answers.quoting_focus_areas.includes(opt.value) : false}
                        onChange={() => toggleMulti('quoting_focus_areas', opt.value)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {Array.isArray(answers.quoting_focus_areas) && answers.quoting_focus_areas.includes('other') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.quoting_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, quoting_other_text: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {showComplianceSub && (
            <section className="rounded-2xl border p-5 shadow-sm bg-white">
              <h3 className="text-lg font-medium mb-3">Compliance Details</h3>
              <div className="mb-4">
                <label className="block mb-2 font-medium">{Spokes.compliance_details.questions[0].label}</label>
                <div className="flex flex-col gap-2">
                  {Spokes.compliance_details.questions[0].options.map(opt => (
                    <label key={opt.value} className="inline-flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4"
                        checked={Array.isArray(answers.compliance_focus_areas) ? answers.compliance_focus_areas.includes(opt.value) : false}
                        onChange={() => toggleMulti('compliance_focus_areas', opt.value)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              {Array.isArray(answers.compliance_focus_areas) && answers.compliance_focus_areas.includes('other') && (
                <div className="mt-3">
                  <label className="block mb-2 font-medium">Please specify</label>
                  <input
                    type="text"
                    className="border rounded-lg p-2 w-full"
                    value={answers.compliance_other_text || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, compliance_other_text: e.target.value }))}
                  />
                </div>
              )}
            </section>
          )}

          {/* Always show the button as long as we have a role */}
          {answers.role && (
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center rounded-2xl bg-[#1C7B7B] px-6 py-3 text-white font-medium hover:bg-[#156363] transition-colors duration-200 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting…' : 'Get my booth recommendation'}
            </button>
          )}
        </form>
      </div>

      {/* Recommendation Modal */}
      {showModal && result && result.booths && (
        <RecommendationModal
          booths={result.booths.map(b => {
            // If it's already an object with id and name, return as is
            if (typeof b === 'object' && b.id) {
              return b;
            }
            // If it's a string in "Booth X: Name" format
            const boothStr = typeof b === 'string' ? b : '';
            const idMatch = boothStr.match(/Booth (\d+):/);
            return {
              id: idMatch ? idMatch[1] : '',
              name: boothStr.replace(/Booth \d+:\s*/, '') || boothStr
            };
          }).sort((a, b) => parseInt(a.id) - parseInt(b.id))}
          onClose={() => setShowModal(false)}
          actions={
            <div className="mt-4 flex flex-col gap-3">
              <button
                onClick={() => {
                  // Clear attendee but keep recommendation
                  localStorage.removeItem(LS_ATTENDEE_KEY);
                  setShowModal(false);
                  nav('/');
                }}
                className="text-sm text-[#0D3443] hover:text-[#0B2B37] hover:underline"
              >
                Fill for a colleague
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem(LS_RECOMMENDATION_KEY);
                  setResult(null);
                  setShowModal(false);
                }}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                Clear recommendation and start over
              </button>
            </div>
          }
        />
      )}
    </div>
  );
}