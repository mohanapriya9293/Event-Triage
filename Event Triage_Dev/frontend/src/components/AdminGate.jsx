import { useState } from 'react';
import { loginWithCredentials } from '../utils/auth';

export default function AdminGate({ onAuthed }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      await loginWithCredentials(username, password);
      onAuthed();
    } catch (e) {
      setErr(e.message || 'Login failed');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 rounded-2xl border p-6 shadow-sm">
      <h1 className="text-2xl font-semibold text-[#0D3443] mb-3">Admin</h1>
      <p className="text-[#5F5F5E] mb-4">Enter the admin password to continue.</p>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="text"
          className="border rounded-lg p-3 w-full"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          type="password"
          className="border rounded-lg p-3 w-full"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {err && <p className="text-red-600 text-sm">{err}</p>}
        <button className="rounded-2xl bg-[#0D3443] text-white px-5 py-3 hover:bg-[#0B2B37] transition">
          Unlock
        </button>
      </form>
    </div>
  );
}