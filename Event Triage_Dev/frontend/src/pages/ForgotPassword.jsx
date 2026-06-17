import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [stage, setStage] = useState('request'); // 'request' or 'reset'
  
  // Get reset token from URL if present
  const resetToken = new URLSearchParams(location.search).get('token');
  if (resetToken && stage === 'request') {
    setStage('reset');
  }

  async function handleRequestReset(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.target);
    const email = formData.get('email');

    try {
      const res = await fetch(`${API_BASE}/api/auth/request-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to request password reset');
      }

      setSuccess(true);
      // In development, use the debug token to go directly to reset page
      if (data.debug?.resetToken) {
        setTimeout(() => {
          navigate(`/reset-password?token=${data.debug.resetToken}`);
        }, 2000);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(e.target);
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const RequestForm = () => (
    <form className="mt-8 space-y-6" onSubmit={handleRequestReset}>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-md p-4 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-600 rounded-md p-4 text-sm">
          If an account exists with this email, you will receive reset instructions shortly.
        </div>
      )}
      
      <div>
        <label htmlFor="email" className="sr-only">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-[#0D3443] focus:border-[#0D3443] focus:z-10 sm:text-sm"
          placeholder="Email address"
        />
      </div>

      <div>
        <button
          type="submit"
          disabled={loading}
          className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[#0D3443] hover:bg-[#0B2B37] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0D3443]"
        >
          {loading ? 'Sending...' : 'Send Reset Instructions'}
        </button>
      </div>

      <div className="text-center">
        <a
          href="/login"
          className="text-sm text-[#0D3443] hover:text-[#0B2B37] font-medium"
        >
          Back to Sign In
        </a>
      </div>
    </form>
  );

  const ResetForm = () => (
    <form className="mt-8 space-y-6" onSubmit={handleResetPassword}>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 rounded-md p-4 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-600 rounded-md p-4 text-sm">
          Password reset successfully! Redirecting to login...
        </div>
      )}
      
      <div className="rounded-md shadow-sm -space-y-px">
        <div>
          <label htmlFor="newPassword" className="sr-only">
            New Password
          </label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            required
            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-[#0D3443] focus:border-[#0D3443] focus:z-10 sm:text-sm"
            placeholder="New Password"
          />
        </div>
        <div>
          <label htmlFor="confirmPassword" className="sr-only">
            Confirm New Password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-[#0D3443] focus:border-[#0D3443] focus:z-10 sm:text-sm"
            placeholder="Confirm New Password"
          />
        </div>
      </div>

      <div>
        <button
          type="submit"
          disabled={loading}
          className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[#0D3443] hover:bg-[#0B2B37] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0D3443]"
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </div>
    </form>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {stage === 'request' ? 'Reset Password' : 'Set New Password'}
          </h2>
          {stage === 'request' && (
            <p className="mt-2 text-center text-sm text-gray-600">
              Enter your email address and we'll send you instructions to reset your password.
            </p>
          )}
        </div>
        
        {stage === 'request' ? <RequestForm /> : <ResetForm />}
      </div>
    </div>
  );
}