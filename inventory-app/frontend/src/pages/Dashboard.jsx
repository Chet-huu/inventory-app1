import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import ItemCard from '../components/ItemCard';

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', price: '', quantity: '', category: '', description: '' });
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/items', {
        params: { page, limit: 12, search: search || undefined, lowStockOnly: lowStockOnly || undefined },
      });
      setItems(res.data.data.items);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [search, lowStockOnly]);

  useEffect(() => {
    const timer = setTimeout(() => fetchItems(1), 300); // debounce search
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/items', {
        ...newItem,
        price: parseFloat(newItem.price),
        quantity: parseInt(newItem.quantity, 10),
      });
      setShowAddForm(false);
      setNewItem({ name: '', price: '', quantity: '', category: '', description: '' });
      fetchItems(1);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      setError(apiErrors ? apiErrors.map((x) => x.message).join(' ') : err.response?.data?.message || 'Failed to add item.');
    } finally {
      setSaving(false);
    }
  };

  const lowStockCount = items.filter((i) => i.quantity <= i.lowStockThreshold).length;

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <div>
          <h1>Inventory dashboard</h1>
          <p className="text-secondary">{pagination.total} items total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddForm((v) => !v)}>
          {showAddForm ? 'Cancel' : '+ Add item'}
        </button>
      </div>

      {showAddForm && (
        <form className="add-item-form" onSubmit={handleAddItem}>
          <div className="form-row">
            <input
              placeholder="Item name"
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              required
            />
            <input
              placeholder="Category"
              value={newItem.category}
              onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
            />
          </div>
          <div className="form-row">
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Price"
              value={newItem.price}
              onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
              required
            />
            <input
              type="number"
              min="0"
              placeholder="Quantity"
              value={newItem.quantity}
              onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
              required
            />
          </div>
          <textarea
            placeholder="Description"
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
          />
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Create item'}
          </button>
        </form>
      )}

      {error && <p className="form-error">{error}</p>}

      <div className="dashboard-controls">
        <input
          type="text"
          placeholder="Search items..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <label className="checkbox-label">
          <input type="checkbox" checked={lowStockOnly} onChange={(e) => setLowStockOnly(e.target.checked)} />
          Low stock only
        </label>
      </div>

      {loading ? (
        <p className="text-secondary">Loading items...</p>
      ) : items.length === 0 ? (
        <p className="text-secondary">No items found.</p>
      ) : (
        <div className="item-grid">
          {items.map((item) => (
            <ItemCard key={item._id} item={item} />
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="pagination">
          <button
            className="btn"
            disabled={pagination.page <= 1}
            onClick={() => fetchItems(pagination.page - 1)}
          >
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button
            className="btn"
            disabled={pagination.page >= pagination.pages}
            onClick={() => fetchItems(pagination.page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
