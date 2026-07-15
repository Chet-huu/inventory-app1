import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, pendingCount } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">Inventory Manager</Link>
      {user && (
        <div className="navbar-actions">
          {user.role === 'admin' && (
            <Link to="/admin/approvals" className="btn btn-ghost navbar-approvals-link">
              Pending approvals
              {pendingCount > 0 && <span className="navbar-badge">{pendingCount}</span>}
            </Link>
          )}
          <span className="navbar-user">{user.name}</span>
          <button onClick={handleLogout} className="btn btn-ghost">Log out</button>
        </div>
      )}
    </nav>
  );
}
