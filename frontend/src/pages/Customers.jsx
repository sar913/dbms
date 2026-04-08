import { useEffect, useState } from 'react';
import { UserPlus, Users, Trash2 } from 'lucide-react';
import { getCustomers, createCustomer, deleteCustomer } from '../services/api';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await getCustomers();
      setCustomers(res.data || []);
    } catch { } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // Enhanced Validation
    if (!form.name.trim()) { setError('Name is required.'); return; }
    if (!/^\d{10}$/.test(form.phone)) { setError('Phone must be exactly 10 digits.'); return; }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Invalid email format.'); return; }

    setSubmitting(true);
    try {
      await createCustomer(form);
      setSuccess('Customer added successfully!');
      setForm({ name: '', phone: '', email: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add customer');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer? This action cannot be undone.')) return;
    try {
      await deleteCustomer(id);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete customer');
    }
  };

  return (
    <div className="page">


      <div className="two-col">
        {/* Form */}
        <div className="card">
          <div className="card-header">
            <h3>Add Customer</h3>
            <UserPlus size={18} color="var(--green-600)" />
          </div>
          <div className="card-body">
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Full Name *</label>
                <input type="text" placeholder="e.g. Rahul Sharma" value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Phone Number *</label>
                <input type="tel" placeholder="e.g. 9876543210" value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Email (optional)</label>
                <input type="email" placeholder="e.g. rahul@example.com" value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <UserPlus size={16} />
                {submitting ? 'Adding...' : 'Add Customer'}
              </button>
            </form>
          </div>
        </div>

        {/* Table */}
        <div className="card">
          <div className="card-header">
            <h3>All Customers</h3>
            <span className="badge badge-green">{customers.length} total</span>
          </div>
          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : customers.length === 0 ? (
            <div className="empty-state">
              <Users size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>No customers yet — add one!</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Joined</th><th></th></tr>
                </thead>
                <tbody>
                  {customers.map((c, i) => (
                    <tr key={c.id}>
                      <td>{i + 1}</td>
                      <td>
                        <div className="customer-cell">
                          <div className="avatar">{c.name[0].toUpperCase()}</div>
                          <div className="customer-info">
                            <div className="name">{c.name}</div>
                          </div>
                        </div>
                      </td>
                      <td>{c.phone}</td>
                      <td>{c.email || <span style={{ color: 'var(--gray-400)' }}>—</span>}</td>
                      <td>{new Date(c.created_at).toLocaleDateString()}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)} title="Delete Customer">
                          <Trash2 size={14} />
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
