// src/components/AdminAnalytics.jsx
import { useEffect, useMemo, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

const EMPTY = {
  submissions: 0,
  networkingCount: 0,
  boothDistribution: {},
  reasons: {},
  issueCounts: {},
  workflowsAreas: {},
  csmTopics: {},
  businessOwnerAnalytics: { workforceSizes: {}, mobileAdoption: {}, growthAmbitions: {} },
};

const sumCounts = (obj) =>
  obj && typeof obj === 'object'
    ? Object.values(obj).reduce((a, b) => a + (Number(b) || 0), 0)
    : 0;

export default function AdminAnalytics() {
  const [summary, setSummary] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => { fetchSummary(); }, []);
  async function fetchSummary() {
    try {
      setLoading(true); setErr(null);
      const res = await fetch(`${API_BASE}/api/summary`);
      const json = await res.json();
      const p = json?.data ?? json ?? {};
      setSummary({
        ...EMPTY,
        ...p,
        issueCounts: p.issueCounts ?? p.issueCount ?? {},
        businessOwnerAnalytics: {
          ...EMPTY.businessOwnerAnalytics,
          ...(p.businessOwnerAnalytics || {}),
          workforceSizes: p.businessOwnerAnalytics?.workforceSizes || {},
          mobileAdoption: p.businessOwnerAnalytics?.mobileAdoption || {},
          growthAmbitions: p.businessOwnerAnalytics?.growthAmbitions || {},
        },
      });
    } catch (e) {
      setErr(e.message);
      setSummary(EMPTY);
    } finally {
      setLoading(false);
    }
  }

  const analytics = useMemo(() => ({
    submissions: summary?.submissions ?? 0,
    businessOwners: summary?.businessOwners ?? summary?.businessOwnersCount ?? 0,
    issuesDiscussed: summary?.issuesDiscussed ?? summary?.issuesDiscussedCount ?? sumCounts(summary?.issueCounts),
    csmMeetings: summary?.csmMeetings ?? summary?.csmMeetingsCount ?? 0,
    networking: summary?.networkingCount ?? (summary?.reasons?.networking ?? 0),
  }), [summary]);

  return (
    <div className="space-y-6">
      {loading && <p className="text-[#5F5F5E]">Loading analytics…</p>}
      {err && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">Error: {err}</p>
        </div>
      )}
      {!loading && !err && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card t="Total Submissions" v={analytics.submissions} />
            <Card t="Business Owners" v={analytics.businessOwners} />
            <Card t="Issues Discussed" v={analytics.issuesDiscussed} />
            <Card t="CSM Meetings" v={analytics.csmMeetings} />
            <Card t="Networking" v={analytics.networking} />
          </div>

          {Object.keys(summary.boothDistribution || {}).length > 0 && (
            <Block title="Booth Distribution"><List2 data={summary.boothDistribution} /></Block>
          )}

          <Block title="Attendance Reasons">
            <List2 data={summary.reasons} label={(s)=>s.replaceAll('_',' ')} />
          </Block>

          {Object.keys(summary.csmTopics || {}).length > 0 && (
            <Block title="CSM Discussion Topics">
              <List2 data={summary.csmTopics} label={(s)=>s.replaceAll('_',' ')} />
            </Block>
          )}

          {Object.keys(summary.workflowsAreas || {}).length > 0 && (
            <Block title="Workflow Streamlining Areas">
              <List2 data={summary.workflowsAreas} label={(s)=>s.replaceAll('_',' ')} />
            </Block>
          )}

          {(Object.keys(summary.businessOwnerAnalytics?.workforceSizes || {}).length > 0 ||
            Object.keys(summary.businessOwnerAnalytics?.growthAmbitions || {}).length > 0) && (
            <div className="bg-white rounded-lg border p-6">
              <h2 className="text-lg font-semibold text-[#0D3443] mb-4">Business Owner Analytics</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Sub t="Workforce Sizes" d={summary.businessOwnerAnalytics?.workforceSizes || {}} label={(s)=>s.replaceAll('_','–') + ' engineers'} />
                <Sub t="Operational Focus" d={summary.businessOwnerAnalytics?.operationalFocus || {}} label={(s)=>s.replaceAll('_',' ')} />
                <Sub t="Growth Ambitions" d={summary.businessOwnerAnalytics?.growthAmbitions || {}} label={(s)=>s.replaceAll('_',' ')} />
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-lg font-semibold text-[#0D3443] mb-4">Export Data</h2>
            <div className="flex gap-4">
              <A href={`${API_BASE}/api/summary.csv`} text="Download Summary CSV" />
              <A href={`${API_BASE}/api/raw.csv`} text="Download Raw Data CSV" />
              <button onClick={fetchSummary} className="border border-[#0D3443] text-[#0D3443] px-4 py-2 rounded-lg hover:bg-gray-50">Refresh Data</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const Card = ({t,v}) => (
  <div className="bg-white rounded-lg border p-4">
    <h3 className="text-sm font-medium text-[#5F5F5E]">{t}</h3>
    <p className="text-2xl font-bold text-[#0D3443]">{v}</p>
  </div>
);

const Block = ({title, children}) => (
  <div className="bg-white rounded-lg border p-6">
    <h2 className="text-lg font-semibold text-[#0D3443] mb-4">{title}</h2>
    {children}
  </div>
);

const List2 = ({data, label=(s)=>s}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {Object.entries(data || {}).map(([k,v])=>(
      <div key={k} className="flex justify-between items-center py-2 border-b">
        <span className="text-[#5F5F5E]">{label(k)}</span>
        <span className="font-semibold text-[#0D3443]">{v}</span>
      </div>
    ))}
  </div>
);

const Sub = ({t,d,label=(s)=>s}) => (
  <div>
    <h3 className="font-medium text-[#0D3443] mb-2">{t}</h3>
    {Object.entries(d || {}).map(([k,v])=>(
      <div key={k} className="flex justify-between items-center py-1 border-b border-gray-100 text-sm">
        <span className="text-[#5F5F5E]">{label(k)}</span>
        <span className="font-semibold text-[#0D3443]">{v}</span>
      </div>
    ))}
  </div>
);

const A = ({href, text}) => (
  <a href={href} download className="bg-[#0D3443] text-white px-4 py-2 rounded-lg hover:bg-[#0B2B37]">{text}</a>
);
