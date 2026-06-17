// src/App.jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AdminLayout from './components/AdminLayout.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AttendeesPage from './components/AttendeesPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import CreateAccount from './pages/CreateAccount.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

// 👇 import your Welcome + Questionnaire components
import WelcomeForm from './components/WelcomeForm.jsx';
import EventTriage from './components/EventTriage.jsx';

// Secure booth components
import SecureBoothLogin from './components/SecureBoothLogin.jsx';
import SecureBoothPanel from './components/SecureBoothPanel.jsx';
import SecureAttendeeDetail from './components/SecureAttendeeDetail.jsx';
import SecureBoothLayout from './components/SecureBoothLayout.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public flow */}
        <Route path="/" element={<WelcomeForm />} />
        <Route path="/triage" element={<EventTriage />} />

        {/* Auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/create-account" element={<ProtectedRoute><CreateAccount /></ProtectedRoute>} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ForgotPassword />} />

        {/* Admin flow with tabs (protected) */}
        <Route element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/attendees" element={<AttendeesPage />} />
          <Route path="/admin/attendees/:uniqueId" element={<AttendeesPage />} />
        </Route>

        {/* Secure booth routes */}
        <Route path="/secure/login" element={<SecureBoothLogin />} />
        <Route element={<SecureBoothLayout />}>
          <Route path="/secure/booth" element={<SecureBoothPanel />} />
          <Route path="/secure/booth/attendee/:uniqueId" element={<SecureAttendeeDetail />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<div style={{ padding: 24 }}>Not Found</div>} />
      </Routes>
    </BrowserRouter>
  );
}
