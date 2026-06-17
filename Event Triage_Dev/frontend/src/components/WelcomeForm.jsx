// src/components/WelcomeForm.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Q0 } from '../data/eventFlow';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export default function WelcomeForm() {
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', company: '', role: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  function onChange(e) {
    const { name, value } = e.target;
    setForm(s => ({ ...s, [name]: value }));
  }

  async function start() {
    setErr(null);

    // simple validation
    if (!form.name?.trim() || !form.email?.trim() || !form.role) {
      setErr('Please enter your name, email, and select your role.');
      return;
    }

    setSaving(true);
    try {
      // One lightweight upsert to create the record + uniqueId
      const res = await fetch(`${API_BASE}/api/triage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendee: {
            name: form.name.trim(),
            email: form.email.trim(),
            company: form.company.trim(),
            role: form.role,
            consent: true
          },
          userAgent: navigator.userAgent
        })
      });

      const json = await res.json();
      if (!res.ok || json?.ok !== true) throw new Error(json?.error || `HTTP ${res.status}`);

      const created = json.data || {};
      
      // Persist locally so the questionnaire can attach to the same record
      localStorage.setItem('jl_attendee', JSON.stringify({
        uniqueId: created.uniqueId,
        name: created.name || form.name.trim(),
        email: created.email || form.email.trim(),
        company: created.company || form.company.trim(),
        role: form.role
      }));

      // Short delay to ensure localStorage is updated
      await new Promise(resolve => setTimeout(resolve, 100));

      // Go to the questionnaire
      nav('/triage', { replace: true });
    } catch (e) {
      setErr(e.message || 'An error occurred while saving your information');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center pt-16 p-4">
      {/* Logo Section */}
      <div className="mb-6">
        <img 
          src="/Joblogic.png"
          alt="Joblogic"
          className="h-12 w-auto"
          style={{ 
            objectFit: 'contain',
            maxWidth: '200px'
          }}
        />
      </div>

      {/* Welcome Text */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-[#0D3443] mb-2">
          Welcome to Grow With Joblogic 2025
        </h1>
        <p className="text-lg text-[#00809B]">
          Let us help you get the most from the day.
        </p>
      </div>

      {/* Form Card */}
      <div className="w-full max-w-md bg-[#0D3443] rounded-2xl shadow-lg p-8">
        <h2 className="text-xl font-semibold text-center text-white mb-6">
          Tell us what you're looking for
        </h2>

        {err && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {err}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-white">
              Name *
            </label>
            <input
              name="name"
              type="text"
              required
              value={form.name}
              onChange={onChange}
              className="w-full p-2.5 mt-1 border rounded-lg focus:ring-1 focus:ring-[#1C7B7B] focus:border-[#1C7B7B] bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white">
              Email *
            </label>
            <input
              name="email"
              type="email"
              required
              value={form.email}
              onChange={onChange}
              className="w-full p-2.5 mt-1 border rounded-lg focus:ring-1 focus:ring-[#1C7B7B] focus:border-[#1C7B7B] bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white">
              Company
            </label>
            <input
              name="company"
              type="text"
              value={form.company}
              onChange={onChange}
              className="w-full p-2.5 mt-1 border rounded-lg focus:ring-1 focus:ring-[#1C7B7B] focus:border-[#1C7B7B] bg-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-white">
              Your Role *
            </label>
            <select
              name="role"
              required
              value={form.role}
              onChange={onChange}
              className="w-full p-2.5 mt-1 border rounded-lg focus:ring-1 focus:ring-[#1C7B7B] focus:border-[#1C7B7B] bg-white"
            >
              <option value="">Select your role...</option>
              {Q0.options.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <button
              onClick={start}
              disabled={saving}
              className="w-full bg-[#1C7B7B] text-white rounded-xl py-3 px-6 hover:bg-[#156363] font-medium transition-colors duration-200 disabled:opacity-50"
            >
              {saving ? 'Starting...' : 'Start Questionnaire'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}