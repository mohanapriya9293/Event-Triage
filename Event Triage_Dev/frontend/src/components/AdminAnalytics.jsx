// src/components/AdminAnalytics.jsx
import { useEffect, useMemo, useState } from 'react';
import { getBoothName } from '../data/boothEnum';
import { authFetch } from '../utils/auth';
import BoothVisitsChart from './charts/BoothVisitsChart';
import VisitTimelineChart from './charts/VisitTimelineChart';
import EntryTypeChart from './charts/EntryTypeChart';
import HorizontalBarChart from './charts/HorizontalBarChart';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

const INITIAL_STATE = {
  totalAttendees: 0,
  boothVisits: {},
  visitsByDate: {},
  topReasons: {},
  attendanceReasons: {},
  csmTopics: {},
  workflowsAreas: {},
  businessOwnerAnalytics: {
    workforceSizes: {},
    mobileAdoption: {},
    growthAmbitions: {},
    operationalFocus: {}
  },
  entryTypes: {
    questionnaire: 0,
    direct: 0,
    total: 0
  }
};

const REASON_LABELS = {
  discuss_issue: 'Discuss a specific issue',
  meet_csm: 'Meet my Customer Success Manager',
  networking: 'Networking',
  learn_features: 'Learn about new features',
  explore_solutions: 'Explore solutions'
};

const sumCounts = (obj) =>
  obj && typeof obj === 'object'
    ? Object.values(obj).reduce((a, b) => a + (Number(b) || 0), 0)
    : 0;

export default function AdminAnalytics() {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [dashboardData, setDashboardData] = useState(INITIAL_STATE);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setErr(null);

        // First get the dashboard data which includes actual counts
        const dashboardRes = await authFetch(`${API_BASE}/api/reports/dashboard`);
        if (!dashboardRes.ok) {
          throw new Error('Failed to fetch dashboard data');
        }

        const dashboardJson = await dashboardRes.json();
        if (!dashboardJson.ok) {
          throw new Error('Invalid dashboard data');
        }
        
        setDashboardData(prev => ({
          ...prev,
          ...dashboardJson.data,
          // Ensure we're using the dashboard data for attendance reasons
          attendanceReasons: dashboardJson.data.attendanceReasons || {},
        }));

      } catch (e) {
        console.error('Error fetching data:', e);
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  // Remove separate fetch functions as we now handle all data fetching in useEffect

  const analytics = useMemo(() => {
    const reasons = dashboardData.attendanceReasons || {};
    return {
      submissions: dashboardData.totalAttendees,
      issuesDiscussed: reasons.discuss_issue || 0,
      meetCSM: reasons.meet_csm || 0,
      networking: reasons.networking || 0,
    };
  }, [dashboardData]);

  return (
    <div className="space-y-4">
      {loading && <p className="text-[#5F5F5E]">Loading analytics…</p>}
      {err && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-600">Error: {err}</p>
        </div>
      )}
      {!loading && !err && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card t="Total Submissions" v={analytics.submissions} />
            <Card t="Issues Discussed" v={analytics.issuesDiscussed} />
            <Card t="Meet CSM" v={analytics.meetCSM} />
            <Card t="Networking" v={analytics.networking} />
          </div>

          {/* Entry Type Distribution */}
          <div className="bg-white rounded-lg shadow p-4 mt-3">
            <h3 className="text-base font-semibold text-[#0D3443] mb-3">Entry Type Distribution</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-[200px]">
                <EntryTypeChart data={dashboardData.entryTypes} />
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Questionnaire Entries</span>
                    <span className="font-medium">{dashboardData.entryTypes.questionnaire} ({dashboardData.entryTypes.total ? ((dashboardData.entryTypes.questionnaire / dashboardData.entryTypes.total) * 100).toFixed(1) : 0}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div 
                      className="bg-[#0D3443] h-1.5 rounded-full" 
                      style={{ width: `${dashboardData.entryTypes.total ? (dashboardData.entryTypes.questionnaire / dashboardData.entryTypes.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Booth walk-up entries</span>
                    <span className="font-medium">{dashboardData.entryTypes.direct} ({dashboardData.entryTypes.total ? ((dashboardData.entryTypes.direct / dashboardData.entryTypes.total) * 100).toFixed(1) : 0}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div 
                      className="bg-[#0D3443] h-1.5 rounded-full" 
                      style={{ width: `${dashboardData.entryTypes.total ? (dashboardData.entryTypes.direct / dashboardData.entryTypes.total) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Visit Analytics */}
          <div className="mt-4 space-y-4">
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold text-[#0D3443] mb-3">Booth Visit Analytics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-[200px]">
                  <BoothVisitsChart 
                    data={Object.entries(dashboardData.boothVisits).reduce((acc, [boothId, count]) => ({
                      ...acc,
                      [boothId]: {
                        name: getBoothName(boothId),
                        visits: count
                      }
                    }), {})} 
                  />
                </div>
                <div className="space-y-2">
                  {Object.entries(dashboardData.boothVisits).map(([boothId, count]) => {
                    const totalVisits = Object.values(dashboardData.boothVisits).reduce((a, b) => a + b, 0);
                    const percentage = totalVisits ? ((count / totalVisits) * 100).toFixed(1) : 0;
                    
                    return (
                      <div key={boothId} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>{getBoothName(boothId)}</span>
                          <span className="font-medium">{count} visits ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div 
                            className="bg-[#0D3443] h-1.5 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-[#0D3443] mb-4">Visit Timeline</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <VisitTimelineChart data={dashboardData.visitsByDate} />
                </div>
                <div className="space-y-2">
                  {Object.entries(dashboardData.visitsByDate)
                    .sort((a, b) => b[0].localeCompare(a[0]))
                    .map(([date, count]) => (
                      <div key={date} className="flex justify-between items-center py-2 border-b">
                        <span>{new Date(date).toLocaleDateString()}</span>
                        <span className="font-medium">{count} visits</span>
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          </div>

          {/* Reasons and Topics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Attendance Reasons */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold text-[#0D3443] mb-3">Attendance Reasons</h3>
              <div className="h-[180px]">
                <HorizontalBarChart 
                  data={dashboardData.attendanceReasons || {}} 
                  label={(key) => REASON_LABELS[key] || key}
                />
              </div>
              <div className="mt-4 space-y-2">
                {Object.entries(REASON_LABELS).map(([key, label]) => (
                  <div key={key} className="flex justify-between text-sm border-b py-1">
                    <span>{label}</span>
                    <span className="font-medium">{dashboardData.attendanceReasons?.[key] || 0}</span>
                  </div>
                ))}
                {(!dashboardData.attendanceReasons || 
                  Object.values(dashboardData.attendanceReasons).every(v => v === 0)) && (
                  <div className="text-gray-500 text-sm italic">No attendance reasons recorded yet</div>
                )}
              </div>
            </div>

            {/* CSM Topics */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-base font-semibold text-[#0D3443] mb-3">CSM Discussion Topics</h3>
              <div className="h-[180px]">
                <HorizontalBarChart 
                  data={dashboardData.csmTopics} 
                  label={(s) => s.replaceAll('_', ' ')}
                />
              </div>
              <div className="mt-4 space-y-2">
                {Object.entries(dashboardData.csmTopics || {}).map(([topic, count]) => (
                  <div key={topic} className="flex justify-between text-sm border-b py-1">
                    <span>{topic.replaceAll('_', ' ')}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                ))}
                {(!dashboardData.csmTopics || Object.keys(dashboardData.csmTopics).length === 0) && (
                  <div className="text-gray-500 text-sm italic">No CSM discussions recorded yet</div>
                )}
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-lg font-semibold text-[#0D3443] mb-4">Export Data</h2>
            <div className="flex gap-4">
              <A href={`${API_BASE}/api/summary.csv`} text="Download Summary CSV" />
              <A href={`${API_BASE}/api/raw.csv`} text="Download Raw Data CSV" />
              <button onClick={() => window.location.reload()} className="border border-[#0D3443] text-[#0D3443] px-4 py-2 rounded-lg hover:bg-gray-50">Refresh Data</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const Card = ({t,v}) => (
  <div className="bg-white rounded-lg border p-3">
    <h3 className="text-xs font-medium text-[#5F5F5E]">{t}</h3>
    <p className="text-xl font-bold text-[#0D3443]">{v}</p>
  </div>
);

const A = ({href, text}) => (
  <button 
    onClick={() => {
      import('../utils/download').then(module => {
        module.downloadAuthenticatedFile(href)
          .catch(error => {
            console.error('Download failed:', error);
            alert('Download failed. Please try again.');
          });
      });
    }} 
    className="bg-[#0D3443] text-white px-4 py-2 rounded-lg hover:bg-[#0B2B37]"
  >
    {text}
  </button>
);
