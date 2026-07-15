import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Same session check as PrivateRoute, plus a role check: only admins get
// past this. Everyone else (including logged-in employees) is bounced to
// the dashboard rather than seeing the approvals page.
export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="page-loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
