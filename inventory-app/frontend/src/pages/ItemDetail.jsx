import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [form, setForm] = useState({ price: '', quantity: '', description: '' });
  const [history, setHistory] = useState([]);
  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [itemRes, historyRes, qrRes] = await Promise.all([
        api.get(`/items/${id}`),
        api.get(`/items/${id}/history`),
        api.get(`/items/${id}/qrcode`),
      ]);
      const fetchedItem = itemRes.data.data.item;
      setItem(fetchedItem);
      setForm({
        price: fetchedItem.price,
        quantity: fetchedItem.quantity,
        description: fetchedItem.description || '',
      });
      setHistory(historyRes.data.data.history);
      setQrCode(qrRes.data.data.qrCode);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load item.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.patch(`/items/${id}`, {
        price: parseFloat(form.price),
        quantity: parseInt(form.quantity, 10),
        description: form.description,
      });
      setItem(res.data.data.item);
      setMessage(res.data.message || 'Changes saved.');
      const historyRes = await api.get(`/items/${id}/history`);
      setHistory(historyRes.data.data.history);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!item) return;
    setForm({ price: item.price, quantity: item.quantity, description: item.description || '' });
    setMessage('');
    setError('');
  };

  const handleDownloadQR = async () => {
    const res = await api.get(`/items/${id}/qrcode/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.sku}-qr.png`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) return <div className="page-container"><p>Loading...</p></div>;
  if (!item) return <div className="page-container"><p>{error || 'Item not found.'}</p></div>;

  const isLowStock = item.quantity <= item.lowStockThreshold;

  return (
    <div className="page-container">
      <div className="detail-header">
        <button className="btn" onClick={() => navigate('/')}>&larr; Back</button>
        <div>
          <h1>{item.name}</h1>
          <p className="text-secondary">SKU {item.sku}, {item.category}</p>
        </div>
        <span className={`badge ${isLowStock ? 'badge-danger' : 'badge-success'}`}>
          {isLowStock ? 'Low stock' : 'In stock'}
        </span>
      </div>

      {message && <p className="form-success">{message}</p>}
      {error && <p className="form-error">{error}</p>}

      <div className="detail-grid">
        <form className="edit-card" onSubmit={handleSave}>
          <div className="form-row">
            <div>
              <label htmlFor="price">Price</label>
              <input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>
            <div>
              <label htmlFor="quantity">Quantity</label>
              <input
                id="quantity"
                type="number"
                min="0"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                required
              />
            </div>
          </div>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
            <button type="button" className="btn" onClick={handleCancel}>Cancel</button>
          </div>
        </form>

        <div className="qr-card">
          <p className="text-secondary">Item QR code</p>
          {qrCode && <img src={qrCode} alt={`QR code for ${item.name}`} className="qr-image" />}
          <p className="qr-hint">Always resolves to the latest price and quantity</p>
          <button className="btn" onClick={handleDownloadQR}>Download</button>
        </div>
      </div>

      <h2>Change history</h2>
      <div className="history-list">
        {history.length === 0 && <p className="text-secondary">No changes recorded yet.</p>}
        {history.map((h) => (
          <div key={h._id} className="history-row">
            <div className="history-avatar">
              {h.userSnapshot.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <span className="history-text">
              {h.userSnapshot.name} {describeChange(h)}
            </span>
            <span className="history-time">{new Date(h.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function describeChange(entry) {
  if (entry.action === 'create') return 'created this item';
  if (entry.action === 'archive') return 'archived this item';
  if (entry.action === 'restore') return 'restored this item';
  if (entry.field === 'price') return `changed price $${Number(entry.oldValue).toFixed(2)} to $${Number(entry.newValue).toFixed(2)}`;
  if (entry.field === 'quantity') return `changed quantity ${entry.oldValue} to ${entry.newValue}`;
  return `updated ${entry.field}`;
}
