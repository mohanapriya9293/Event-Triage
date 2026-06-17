import { Navigate } from 'react-router-dom';
import { getSession } from '../utils/auth';

export default function ProtectedRoute({ children }) {
  const session = getSession();
  
  if (!session) {
    // Redirect to login if not authenticated
    return <Navigate to="/login" replace />;
  }

  // Also check for admin role
  if (session.user?.role !== 'admin') {
    // Redirect unauthorized users to login
    return <Navigate to="/login" replace />;
  }

  return children;
}