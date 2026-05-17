import { useEffect, useState } from 'react';
import { UserPlus, Users, Trash2, Search } from 'lucide-react';
import { getCustomers, createCustomer, deleteCustomer } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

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
    // Enhanced Validation
    if (!form.name.trim()) { toast.error('Name is required.'); return; }
    if (!/^\d{10}$/.test(form.phone)) { toast.error('Phone must be exactly 10 digits.'); return; }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { toast.error('Invalid email format.'); return; }

    setSubmitting(true);
    try {
      await createCustomer(form);
      toast.success('Customer added successfully!');
      setForm({ name: '', phone: '', email: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add customer');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer? This action cannot be undone.')) return;
    try {
      await deleteCustomer(id);
      toast.success('Customer deleted successfully!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete customer');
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
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="fullName">Full Name *</label>
                <input id="fullName" type="text" placeholder="e.g. Rahul Sharma" value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Phone Number *</label>
                <input id="phone" type="tel" placeholder="e.g. 9876543210" value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email (optional)</label>
                <input id="email" type="email" placeholder="e.g. rahul@example.com" value={form.email}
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
            <span className="badge badge-green">{filteredCustomers.length} total</span>
          </div>
          
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--gray-100)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--gray-400)' }} />
              <input
                type="text"
                placeholder="Search by name, phone or email..."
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
          ) : filteredCustomers.length === 0 ? (
            <div className="empty-state">
              <Users size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>{searchQuery ? 'No matching customers found' : 'No customers yet — add one!'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Joined</th><th></th></tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c, i) => (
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
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)} title="Delete Customer" aria-label={`Delete customer ${c.name}`}>
                          <Trash2 size={14} aria-hidden="true" />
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
