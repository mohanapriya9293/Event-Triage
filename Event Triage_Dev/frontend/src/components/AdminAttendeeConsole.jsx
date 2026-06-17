// src/components/AdminAttendeeConsole.jsx
import { useState } from "react";
const API = import.meta.env.VITE_API_BASE || "http://localhost:5178";

export default function AdminAttendeeConsole() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [detail, setDetail] = useState(null);
  const [booth, setBooth] = useState("Field Operations");
  const [staff, setStaff] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pagination, setPagination] = useState({
    current: 1,
    total: 0,
    perPage: 10
  });

  const search = async (page = 1) => {
    setErr("");
    try {
      const r = await fetch(`${API}/api/triage?q=${encodeURIComponent(q)}&page=${page}&limit=${pagination.perPage}`);
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Search failed");
      setRows(j.data || []);
      if (j.pagination) {
        setPagination(j.pagination);
      }
    } catch (e) {
      setErr(e.message || "Search failed");
    }
  };

  const load = async (uniqueId) => {
    setErr("");
    try {
      const r = await fetch(`${API}/api/attendees/${encodeURIComponent(uniqueId)}`);
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Fetch failed");
      setDetail(j.data);
    } catch (e) {
      setErr(e.message || "Fetch failed");
    }
  };

  const markVisit = async () => {
    if (!detail) return;
    setBusy(true); setErr("");
    try {
      const r = await fetch(`${API}/api/attendees/${encodeURIComponent(detail.uniqueId)}/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booth, staff }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Visit failed");
      setDetail(j.data);
    } catch (e) {
      setErr(e.message || "Visit failed");
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (!detail || !note.trim()) return;
    setBusy(true); setErr("");
    try {
      const r = await fetch(`${API}/api/attendees/${encodeURIComponent(detail.uniqueId)}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ booth, staff, text: note.trim() }),
      });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error(j.error || "Note failed");
      setDetail(j.data);
      setNote("");
    } catch (e) {
      setErr(e.message || "Note failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="rounded-2xl border p-4 bg-white">
        <h2 className="text-lg font-semibold text-[#0D3443] mb-3">Search Attendees</h2>
        <div className="flex gap-2">
          <input
            className="border rounded-lg p-3 w-full"
            placeholder="Search name, email, or uniqueId"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="rounded-xl bg-[#0D3443] text-white px-4" onClick={search}>Search</button>
        </div>
        {err && <p className="text-sm text-red-600 mt-2">{err}</p>}

        <div className="mt-4 max-h-[320px] overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2">Unique ID</th>
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2">Company</th>
              </tr>
            </thead>
            <tbody>
              {(rows || []).map((r) => (
                <tr key={r.uniqueId} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => load(r.uniqueId)}>
                  <td className="py-2 font-mono">{r.uniqueId}</td>
                  <td className="py-2">{r.name}</td>
                  <td className="py-2">{r.email}</td>
                  <td className="py-2">{r.company}</td>
                </tr>
              ))}
              {!rows?.length && <tr><td className="py-3 text-[#5F5F5E]" colSpan={4}>No results</td></tr>}
              <tr>
                <td colSpan={4} className="py-3 text-[#5F5F5E] text-sm">
                  Showing {(pagination.current - 1) * pagination.perPage + 1} to {Math.min(pagination.current * pagination.perPage, pagination.total)} of {pagination.total} results
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border p-4 bg-white">
        <h2 className="text-lg font-semibold text-[#0D3443] mb-3">Attendee Detail</h2>
        {!detail ? (
          <p className="text-[#5F5F5E]">Select a row to view details and record activity.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="font-semibold">{detail.name || "n/a"}</div>
              <div className="text-sm text-[#5F5F5E]">{detail.email || "n/a"} • {detail.company || "n/a"}</div>
              <div className="text-sm text-[#5F5F5E]">ID: <span className="font-mono">{detail.uniqueId}</span></div>
            </div>

            <div className="flex flex-wrap gap-2">
              {detail.issue_area && <span className="px-2 py-1 bg-gray-100 rounded-full text-xs">{detail.issue_area}</span>}
              {(detail.reasons || []).map((x) => <span key={x} className="px-2 py-1 bg-gray-100 rounded-full text-xs">{x}</span>)}
              {(detail.csm_topics || []).map((x) => <span key={x} className="px-2 py-1 bg-gray-100 rounded-full text-xs">{x}</span>)}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-1">Booth</label>
                <select className="border rounded-lg p-2 w-full" value={booth} onChange={(e) => setBooth(e.target.value)}>
                  <option>Field Operations</option>
                  <option>Compliance</option>
                  <option>Safety</option>
                  <option>Risk Management</option>
                  <option>Knowledge & Support Bar</option>
                  <option>System Integrations</option>
                </select>
              </div>
              <div>
                <label className="block text-sm mb-1">Staff</label>
                <input className="border rounded-lg p-2 w-full" value={staff} onChange={(e) => setStaff(e.target.value)} placeholder="Who spoke with them?" />
              </div>
            </div>

            <div>
              <label className="block text-sm mb-1">Add Note</label>
              <textarea className="border rounded-lg p-2 w-full" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you discuss?" />
            </div>

            <div className="flex gap-2">
              <button disabled={busy} className="rounded-xl bg-[#0D3443] text-white px-4 py-2" onClick={markVisit}>
                {busy ? "Saving..." : "Mark Visit"}
              </button>
              <button disabled={busy || !note.trim()} className="rounded-xl border px-4 py-2" onClick={addNote}>
                Add Note
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium mb-1">Visits</h3>
                {(detail.visits || []).length ? (
                  <ul className="text-sm space-y-1">
                    {[...detail.visits].reverse().map((v, i) => (
                      <li key={i}>{new Date(v.at).toLocaleString()} — {v.booth} {v.staff ? `(${v.staff})` : ""}</li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-[#5F5F5E]">No visits yet.</p>}
              </div>
              <div>
                <h3 className="font-medium mb-1">Notes</h3>
                {(detail.notes || []).length ? (
                  <ul className="text-sm space-y-2">
                    {[...detail.notes].reverse().map((n, i) => (
                      <li key={i}>
                        {new Date(n.at).toLocaleString()} — <strong>{n.booth || "—"}</strong> {n.staff ? `(${n.staff})` : ""}<br />
                        {n.text}
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-[#5F5F5E]">No notes yet.</p>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
