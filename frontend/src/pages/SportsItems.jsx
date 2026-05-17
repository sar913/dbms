import { useEffect, useState } from 'react';
import { ShieldCheck, Plus, Trash2, Package, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import { getItems, createItem, deleteItem } from '../services/api';
import { toast } from 'react-hot-toast';

export default function SportsItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', price: '', quantity: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = items.filter(it => 
    it.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const load = async () => {
    setLoading(true);
    try { const res = await getItems(); setItems(res.data || []); }
    catch { } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) { toast.error('Name and price are required.'); return; }
    setSubmitting(true);
    try {
      await createItem({ name: form.name, price: parseFloat(form.price), quantity: parseInt(form.quantity) });
      toast.success('Item added successfully!');
      setForm({ name: '', price: '', quantity: 1 });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add item');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this item?')) return;
    try { 
      await deleteItem(id); 
      toast.success('Item deleted successfully!');
      load(); 
    } catch { 
      toast.error('Failed to delete item'); 
    }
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
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="itemName">Item Name *</label>
                <input id="itemName" type="text" placeholder="e.g. Football" value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="itemPrice">Price (₹) *</label>
                  <input id="itemPrice" type="number" min={0} step="0.01" placeholder="0.00" value={form.price}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label htmlFor="itemQty">Quantity</label>
                  <input id="itemQty" type="number" min={1} value={form.quantity}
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
            <span className="badge badge-green">{filteredItems.length} items</span>
          </div>

          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--gray-100)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--gray-400)' }} />
              <input
                type="text"
                placeholder="Search items by name..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 36px',
                  borderRadius: '6px',
                  border: '1px solid var(--gray-200)',
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-main)',
                  transition: 'border-color 0.2s'
                }}
              />
            </div>
          </div>

          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : filteredItems.length === 0 ? (
            <div className="empty-state">
              <Package size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>{searchQuery ? 'No matching items found' : 'No items added yet'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Name</th><th>Price</th><th>Qty</th><th></th></tr>
                </thead>
                <tbody>
                  {filteredItems.map((it, i) => (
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
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(it.id)} aria-label={`Delete sports item ${it.name}`}>
                          <Trash2 size={13} aria-hidden="true" /> Delete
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
