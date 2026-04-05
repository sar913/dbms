import { useEffect, useState } from 'react';
import { ShieldCheck, Plus, Trash2, Package, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getItems, createItem, deleteItem } from '../services/api';

export default function SportsItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', price: '', quantity: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await getItems(); setItems(res.data || []); }
    catch { } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!form.name.trim() || !form.price) { setError('Name and price are required.'); return; }
    setSubmitting(true);
    try {
      await createItem({ name: form.name, price: parseFloat(form.price), quantity: parseInt(form.quantity) });
      setSuccess('Item added!');
      setForm({ name: '', price: '', quantity: 1 });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add item');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try { await deleteItem(id); load(); } catch { alert('Failed to delete'); }
  };

  return (
    <div className="page">

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3>Add Item</h3>
            <Plus size={18} color="var(--green-600)" />
          </div>
          <div className="card-body">
            {error && <div className="alert alert-error"><AlertCircle size={15} /> {error}</div>}
            {success && <div className="alert alert-success"><CheckCircle2 size={15} /> {success}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Item Name *</label>
                <input type="text" placeholder="e.g. Football" value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Price (₹) *</label>
                  <input type="number" min={0} step="0.01" placeholder="0.00" value={form.price}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Quantity</label>
                  <input type="number" min={1} value={form.quantity}
                    onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <Plus size={16} /> {submitting ? 'Adding...' : 'Add Item'}
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>All Items</h3>
            <span className="badge badge-green">{items.length} items</span>
          </div>
          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Package size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>No items added yet</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Name</th><th>Price</th><th>Qty</th><th></th></tr>
                </thead>
                <tbody>
                  {items.map((it, i) => (
                    <tr key={it.id}>
                      <td>{i + 1}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <ShieldCheck size={15} color="var(--green-600)" />
                          <strong>{it.name}</strong>
                        </span>
                      </td>
                      <td>₹{parseFloat(it.price).toLocaleString()}</td>
                      <td>
                        <span className={`badge ${it.quantity > 0 ? 'badge-green' : 'badge-red'}`}>
                          {it.quantity}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(it.id)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
