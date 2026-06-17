const KEY = 'admin_session';
const TTL_HOURS = 8;
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export function getSession() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const { exp, user, token } = JSON.parse(raw);
    if (!exp || Date.now() > exp || !token) {
      localStorage.removeItem(KEY);
      return null;
    }
    return { user, token };
  } catch {
    return null;
  }
}

export async function loginWithCredentials(username, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || 'Login failed');
  }
  const data = await res.json().catch(() => ({}));
  const exp = Date.now() + TTL_HOURS * 60 * 60 * 1000;
  localStorage.setItem(KEY, JSON.stringify({ exp, user: data.user, token: data.token }));
  return data.user;
}

export async function authFetch(url, options = {}) {
  const session = getSession();
  if (!session?.token) {
    console.error('No valid session found');
    window.location.href = '/login';
    throw new Error('Authentication required');
  }

  const headers = { 
    ...options.headers,
    'Authorization': `Bearer ${session.token}`,
    'Content-Type': 'application/json'
  };

  const res = await fetch(url, { ...options, headers });
  
  if (res.status === 401) {
    // Token expired or invalid
    console.error('Authentication failed');
    localStorage.removeItem(KEY);
    window.location.href = '/login';
    throw new Error('Authentication failed');
  }

  return res;
}

export function logout() {
  localStorage.removeItem(KEY);
  window.location.reload();
}
