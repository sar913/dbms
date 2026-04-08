import { useEffect, useState } from 'react';
import {
  CreditCard,
  DollarSign,
  ReceiptText,
  TrendingUp,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { getPayments, createPayment, getBookings, deletePayment } from '../services/api';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ booking_id: '', amount: '', method: 'cash' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, bRes] = await Promise.all([getPayments(), getBookings()]);
      setPayments(pRes.data || []);
      setBookings((bRes.data || []).filter(b => b.status === 'confirmed'));
    } catch { } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleBookingSelect = (e) => {
    const id = e.target.value;
    const booking = bookings.find(b => b.id === id);
    setForm(p => ({ ...p, booking_id: id, amount: booking ? booking.total_amount : '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.booking_id || !form.amount) { setError('All fields are required.'); return; }
    setSubmitting(true);
    try {
      await createPayment(form);
      setShowModal(false);
      setForm({ booking_id: '', amount: '', method: 'cash' });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record payment');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this payment record? This will not cancel the booking.')) return;
    try {
      await deletePayment(id);
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete payment');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const format12h = (time24) => {
    if (!time24) return '—';
    const [hours, mins] = time24.split(':');
    let h = parseInt(hours);
    const m = mins.slice(0, 2);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  };

  const totalRevenue = payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const highestPay = payments.length ? Math.max(...payments.map(p => parseFloat(p.amount || 0))) : 0;

  return (
    <div className="page">

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-icon blue"><DollarSign size={22} strokeWidth={2} /></div>
          <div className="kpi-value">₹{highestPay.toLocaleString()}</div>
          <div className="kpi-label">Highest Pay</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon green"><ReceiptText size={22} strokeWidth={2} /></div>
          <div className="kpi-value">{payments.length}</div>
          <div className="kpi-label">Total Payments</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon orange"><TrendingUp size={22} strokeWidth={2} /></div>
          <div className="kpi-value">₹{payments.length ? Math.round(totalRevenue / payments.length).toLocaleString() : 0}</div>
          <div className="kpi-label">Avg. per Transaction</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Payment History</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Record Payment
          </button>
        </div>
        {loading ? (
          <div className="spinner-wrap"><div className="spinner" /></div>
        ) : payments.length === 0 ? (
          <div className="empty-state">
            <CreditCard size={40} strokeWidth={1.5} color="var(--gray-300)" />
            <p>No payments recorded yet</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Customer</th><th>Booking Date</th><th>Slot</th><th>Amount</th><th>Method</th><th>Paid At</th><th></th></tr>
              </thead>
              <tbody>
                {payments.map((p, i) => (
                  <tr key={p.id}>
                    <td>{i + 1}</td>
                    <td>
                      <div className="customer-cell">
                        <div className="avatar">{(p.bookings?.customers?.name || 'U')[0].toUpperCase()}</div>
                        <div className="customer-info">
                          <div className="name">{p.bookings?.customers?.name || '—'}</div>
                          <div className="detail">{p.bookings?.customers?.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td>{formatDate(p.bookings?.booking_date)}</td>
                    <td>{format12h(p.bookings?.start_time)} – {format12h(p.bookings?.end_time)}</td>
                    <td><strong style={{ color: 'var(--green-700)' }}>₹{parseFloat(p.amount).toLocaleString()}</strong></td>
                    <td><span className="badge badge-blue">{p.method}</span></td>
                    <td>{formatDate(p.paid_at)}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)} title="Delete Payment">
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

      {/* Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal">
            <div className="modal-header">
              <h3>Record Payment</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            {error && <div className="alert alert-error"><AlertCircle size={15} /> {error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Select Booking *</label>
                <select value={form.booking_id} onChange={handleBookingSelect}>
                  <option value="">— Select confirmed booking —</option>
                  {bookings.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.customers?.name} — {b.booking_date} ({b.start_time?.slice(0, 5)}–{b.end_time?.slice(0, 5)}) — ₹{b.total_amount}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Amount (₹) *</label>
                <input type="number" min={1} step="0.01" placeholder="0.00" value={form.amount}
                  onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Payment Method</label>
                <select value={form.method} onChange={e => setForm(p => ({ ...p, method: e.target.value }))}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>
                  <X size={15} /> Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : <><CheckCircle2 size={15} /> Record Payment</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
