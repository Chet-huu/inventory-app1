import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PendingApprovals() {
  const [users, setUsers] = useState([]);
  const [roleChoices, setRoleChoices] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const { refreshPendingCount } = useAuth();

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/auth/pending-users');
      setUsers(res.data.data.users);
      setRoleChoices(Object.fromEntries(res.data.data.users.map((u) => [u._id, 'employee'])));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load pending requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleReview = async (id, action) => {
    setBusyId(id);
    setError('');
    try {
      await api.patch(`/auth/users/${id}/review`, { action, role: roleChoices[id] });
      setUsers((prev) => prev.filter((u) => u._id !== id));
      refreshPendingCount();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update this request.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page-container">
      <h1>Pending account requests</h1>
      <p className="text-secondary">
        New sign-ups wait here until you approve them. Nobody can log in — or scan an item's QR code — until their
        account is approved.
      </p>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="text-secondary">Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-secondary">No pending requests right now.</p>
      ) : (
        <div className="history-list">
          {users.map((u) => (
            <div key={u._id} className="approval-row">
              <div className="history-avatar">{u.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}</div>
              <div className="approval-info">
                <span className="history-text">{u.name}</span>
                <span className="text-secondary">{u.email}</span>
              </div>
              <select
                className="approval-role-select"
                value={roleChoices[u._id] || 'employee'}
                onChange={(e) => setRoleChoices((prev) => ({ ...prev, [u._id]: e.target.value }))}
                disabled={busyId === u._id}
              >
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
              </select>
              <button
                className="btn btn-primary"
                disabled={busyId === u._id}
                onClick={() => handleReview(u._id, 'approve')}
              >
                Approve
              </button>
              <button
                className="btn"
                disabled={busyId === u._id}
                onClick={() => handleReview(u._id, 'reject')}
              >
                Reject
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
