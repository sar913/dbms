import { useEffect, useState } from 'react';
import { Wrench, ClipboardList, Plus, AlertCircle, CheckCircle2, Trash2, Search } from 'lucide-react';
import { getMaintenance, createMaintenance, deleteMaintenance } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Maintenance() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ description: '', cost: '' });
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter(l => 
    l.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const load = async () => {
    setLoading(true);
    try { const res = await getMaintenance(); setLogs(res.data || []); }
    catch { } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description.trim()) { toast.error('Description is required.'); return; }
    setSubmitting(true);
    try {
      await createMaintenance({ description: form.description, cost: parseFloat(form.cost) || 0 });
      toast.success('Maintenance log added successfully!');
      setForm({ description: '', cost: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add log');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this maintenance record?')) return;
    try {
      await deleteMaintenance(id);
      toast.success('Maintenance record deleted successfully!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete record');
    }
  };

  const totalCost = logs.reduce((s, l) => s + parseFloat(l.cost || 0), 0);

  return (
    <div className="page">

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-icon red"><Wrench size={22} strokeWidth={2} /></div>
          <div className="kpi-value">₹{totalCost.toLocaleString()}</div>
          <div className="kpi-label">Total Maintenance Cost</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon orange"><ClipboardList size={22} strokeWidth={2} /></div>
          <div className="kpi-value">{logs.length}</div>
          <div className="kpi-label">Total Log Entries</div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3>Add Log Entry</h3>
            <Wrench size={18} color="var(--green-600)" />
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="description">Description *</label>
                <textarea id="description" rows={3} placeholder="e.g. Replaced turf net, repaired goalpost…" value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="cost">Cost (₹)</label>
                <input id="cost" type="number" min={0} step="0.01" placeholder="0.00" value={form.cost}
                  onChange={e => setForm(p => ({ ...p, cost: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                <Plus size={16} /> {submitting ? 'Saving...' : 'Add Log'}
              </button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Maintenance Logs</h3>
            <span className="badge badge-orange">{filteredLogs.length} entries</span>
          </div>

          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--gray-100)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--gray-400)' }} />
              <input
                type="text"
                placeholder="Search logs by description..."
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
          ) : filteredLogs.length === 0 ? (
            <div className="empty-state">
              <Wrench size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>{searchQuery ? 'No matching logs found' : 'No logs yet'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Description</th><th>Cost</th><th>Date</th><th></th></tr>
                </thead>
                <tbody>
                  {filteredLogs.map((l, i) => (
                    <tr key={l.id}>
                      <td>{i + 1}</td>
                      <td style={{ maxWidth: 300 }}>{l.description}</td>
                      <td>
                        <span style={{ color: parseFloat(l.cost) > 0 ? 'var(--danger)' : 'var(--gray-400)', fontWeight: 700 }}>
                          {parseFloat(l.cost) > 0 ? `₹${parseFloat(l.cost).toLocaleString()}` : '—'}
                        </span>
                      </td>
                      <td>{new Date(l.logged_at).toLocaleString()}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(l.id)} title="Delete Log" aria-label={`Delete maintenance log entry ${i + 1}`}>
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
