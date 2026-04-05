import { useEffect, useState } from 'react';
import { Wrench, ClipboardList, Plus, AlertCircle, CheckCircle2, Trash2 } from 'lucide-react';
import { getMaintenance, createMaintenance, deleteMaintenance } from '../services/api';

export default function Maintenance() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ description: '', cost: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try { const res = await getMaintenance(); setLogs(res.data || []); }
    catch { } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!form.description.trim()) { setError('Description is required.'); return; }
    setSubmitting(true);
    try {
      await createMaintenance({ description: form.description, cost: parseFloat(form.cost) || 0 });
      setSuccess('Maintenance log added!');
      setForm({ description: '', cost: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add log');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this maintenance record?')) return;
    try {
      await deleteMaintenance(id);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete record');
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
            {error && <div className="alert alert-error"><AlertCircle size={15} /> {error}</div>}
            {success && <div className="alert alert-success"><CheckCircle2 size={15} /> {success}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Description *</label>
                <textarea rows={3} placeholder="e.g. Replaced turf net, repaired goalpost…" value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Cost (₹)</label>
                <input type="number" min={0} step="0.01" placeholder="0.00" value={form.cost}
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
            <span className="badge badge-orange">{logs.length} entries</span>
          </div>
          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : logs.length === 0 ? (
            <div className="empty-state">
              <Wrench size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>No logs yet</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Description</th><th>Cost</th><th>Date</th><th></th></tr>
                </thead>
                <tbody>
                  {logs.map((l, i) => (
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
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(l.id)} title="Delete Log">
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
