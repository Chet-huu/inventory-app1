import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';

// This is the page a phone lands on when it scans a printed item QR code.
// The QR encodes a URL like /scan/:token on this frontend; this page then
// calls the (auth-protected) backend to resolve it. Because the route is
// wrapped in <PrivateRoute> in App.jsx, anyone not already logged in as an
// admin/employee is bounced to /login first and never sees item data.
export default function ScanResult() {
  const { token } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get(`/items/scan/${token}`)
      .then((res) => {
        if (!cancelled) setItem(res.data.data.item);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Could not resolve this QR code.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="page-container">
      <Link to="/" className="btn">&larr; Back to dashboard</Link>

      {loading && <p className="text-secondary" style={{ marginTop: 16 }}>Loading scanned item...</p>}
      {error && <p className="form-error" style={{ marginTop: 16 }}>{error}</p>}

      {item && (
        <div className="scan-result-card">
          <h1>{item.name}</h1>
          <p className="text-secondary">SKU {item.sku} &middot; {item.category}</p>
          {item.description && <p>{item.description}</p>}
          <div className="scan-result-stats">
            <div>
              <span className="text-secondary">Price</span>
              <p className="scan-result-value">${Number(item.price).toFixed(2)}</p>
            </div>
            <div>
              <span className="text-secondary">Quantity</span>
              <p className="scan-result-value">{item.quantity}</p>
            </div>
          </div>
          <p className="qr-hint">Last updated {new Date(item.lastUpdated).toLocaleString()}</p>
        </div>
      )}
    </div>
  );
}
