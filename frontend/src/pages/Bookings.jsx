import { useEffect, useState, useCallback } from 'react';
import {
  CalendarPlus,
  CalendarDays,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Users,
  Loader2,
  Trash2,
} from 'lucide-react';
import { getBookings, createBooking, cancelBooking, deleteBooking, checkSlot, getCustomers, getItems } from '../services/api';

const TURF_PRICE = 500;
const PLAYER_FEE = 30;

export default function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [slotStatus, setSlotStatus] = useState(null);
  const [checkingSlot, setCheckingSlot] = useState(false);

  const [form, setForm] = useState({
    customer_id: '',
    booking_date: '',
    start_time: '',
    end_time: '',
    num_players: 1,
    selectedItems: {},
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes, iRes] = await Promise.all([getBookings(), getCustomers(), getItems()]);
      setBookings(bRes.data || []);
      setCustomers(cRes.data || []);
      setItems(iRes.data || []);
    } catch { } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!form.booking_date || !form.start_time || !form.end_time) { setSlotStatus(null); return; }
    if (form.start_time >= form.end_time) { setSlotStatus(null); return; }
    const timer = setTimeout(async () => {
      setCheckingSlot(true);
      try {
        const res = await checkSlot({ booking_date: form.booking_date, start_time: form.start_time, end_time: form.end_time });
        setSlotStatus(res.data.available ? 'available' : 'unavailable');
      } catch { setSlotStatus(null); } finally { setCheckingSlot(false); }
    }, 500);
    return () => clearTimeout(timer);
  }, [form.booking_date, form.start_time, form.end_time]);

  // Calculate duration in hours
  const getDuration = () => {
    if (!form.start_time || !form.end_time) return 0;
    const start = new Date(`1970-01-01T${form.start_time}:00`);
    const end = new Date(`1970-01-01T${form.end_time}:00`);
    const diff = (end - start) / (1000 * 60 * 60);
    return diff > 0 ? diff : 0;
  };
  const duration = getDuration();

  const itemsTotal = items.reduce((sum, it) => {
    const qty = form.selectedItems[it.id] || 0;
    return sum + qty * parseFloat(it.price);
  }, 0);
  const total = (TURF_PRICE * duration) + (parseInt(form.num_players) * PLAYER_FEE) + itemsTotal;

  const handleItemToggle = (itemId) => {
    setForm(p => {
      const sel = { ...p.selectedItems };
      if (sel[itemId]) delete sel[itemId]; else sel[itemId] = 1;
      return { ...p, selectedItems: sel };
    });
  };
  const handleItemQty = (itemId, qty) => {
    setForm(p => ({ ...p, selectedItems: { ...p.selectedItems, [itemId]: parseInt(qty) || 1 } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    
    // Detailed Validation
    if (!form.customer_id) { setError('Please select a customer.'); return; }
    if (!form.booking_date || !form.start_time || !form.end_time) { setError('Date and time are required.'); return; }
    
    const today = new Date().toISOString().split('T')[0];
    if (form.booking_date < today) {
      setError('Booking date cannot be in the past.');
      return;
    }

    if (form.start_time >= form.end_time) {
      setError('End time must be after start time.');
      return;
    }

    if (slotStatus === 'unavailable') { setError('This slot is already booked.'); return; }

    const itemsPayload = Object.entries(form.selectedItems).map(([item_id, quantity]) => {
      const it = items.find(i => i.id === item_id);
      return { item_id, quantity, unit_price: parseFloat(it?.price || 0) };
    });

    setSubmitting(true);
    try {
      await createBooking({
        customer_id: form.customer_id,
        booking_date: form.booking_date,
        start_time: form.start_time,
        end_time: form.end_time,
        num_players: parseInt(form.num_players),
        turf_price: TURF_PRICE,
        player_fee: PLAYER_FEE,
        items: itemsPayload,
      });
      setSuccess('Booking created successfully!');
      setForm({ customer_id: '', booking_date: '', start_time: '', end_time: '', num_players: 1, selectedItems: {} });
      setSlotStatus(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to create booking');
    } finally { setSubmitting(false); }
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

  const handleCancel = async (id) => {
    if (!window.confirm('Mark this booking as cancelled?')) return;
    try { await cancelBooking(id); load(); } catch { alert('Failed to cancel'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('HARD DELETE: This will permanently remove the booking and all its associated items/payments. Continue?')) return;
    try {
      await deleteBooking(id);
      load();
    } catch { alert('Failed to delete'); }
  };

  return (
    <div className="page">

      <div className="two-col" style={{ gridTemplateColumns: '400px 1fr' }}>
        <div>
          <div className="card">
            <div className="card-header">
              <h3>New Booking</h3>
              <CalendarPlus size={18} color="var(--green-600)" />
            </div>
            <div className="card-body">
              {error && <div className="alert alert-error"><AlertCircle size={15} /> {error}</div>}
              {success && <div className="alert alert-success"><CheckCircle2 size={15} /> {success}</div>}
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Customer *</label>
                  <select value={form.customer_id} onChange={e => setForm(p => ({ ...p, customer_id: e.target.value }))}>
                    <option value="">— Select customer —</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Booking Date *</label>
                  <input type="date" value={form.booking_date} min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm(p => ({ ...p, booking_date: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Time *</label>
                    <input type="time" step="1800" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>End Time *</label>
                    <input type="time" step="1800" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} />
                  </div>
                </div>

                {/* Slot status indicator */}
                {checkingSlot && (
                  <div className="slot-status" style={{ background: 'var(--gray-100)', color: 'var(--gray-600)' }}>
                    <Loader2 size={14} className="spin-icon" /> Checking availability…
                  </div>
                )}
                {!checkingSlot && slotStatus === 'available' && (
                  <div className="slot-status available">
                    <CheckCircle2 size={14} /> Slot is available!
                  </div>
                )}
                {!checkingSlot && slotStatus === 'unavailable' && (
                  <div className="slot-status unavailable">
                    <XCircle size={14} /> Slot already booked
                  </div>
                )}

                <div className="form-group">
                  <label>Number of Players</label>
                  <input type="number" min={1} max={22} value={form.num_players}
                    onChange={e => setForm(p => ({ ...p, num_players: e.target.value }))} />
                </div>

                {items.length > 0 && (
                  <div className="form-group">
                    <label>Sports Items (optional)</label>
                    <div className="item-selector">
                      {items.map(it => {
                        const isSelected = !!form.selectedItems[it.id];
                        return (
                          <div key={it.id} className={`item-row ${isSelected ? 'selected' : ''}`}>
                            <input type="checkbox" id={`item-${it.id}`} checked={isSelected}
                              onChange={() => handleItemToggle(it.id)} />
                            <label htmlFor={`item-${it.id}`}>{it.name}</label>
                            <span className="item-price">₹{it.price}</span>
                            {isSelected && (
                              <input type="number" min={1} max={it.quantity}
                                value={form.selectedItems[it.id]}
                                onChange={e => handleItemQty(it.id, e.target.value)} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Price box */}
                <div className="price-box">
                  <div className="price-box-title">Price Breakdown</div>
                  <div className="price-row">
                    <span>Turf Price ({duration} hr × ₹{TURF_PRICE})</span>
                    <span>₹{TURF_PRICE * duration}</span>
                  </div>
                  <div className="price-row">
                    <span><Users size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />Players ({form.num_players} × ₹{PLAYER_FEE})</span>
                    <span>₹{parseInt(form.num_players) * PLAYER_FEE}</span>
                  </div>
                  {itemsTotal > 0 && <div className="price-row"><span>Items</span><span>₹{itemsTotal}</span></div>}
                  <div className="price-row total"><span>Total</span><span>₹{total}</span></div>
                </div>

                <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 16 }}
                  disabled={submitting || slotStatus === 'unavailable'}>
                  {submitting
                    ? <><Loader2 size={16} className="spin-icon" /> Booking…</>
                    : <><CalendarPlus size={16} /> Confirm Booking</>
                  }
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bookings table */}
        <div className="card">
          <div className="card-header">
            <h3>All Bookings</h3>
            <span className="badge badge-green">{bookings.length} total</span>
          </div>
          {loading ? (
            <div className="spinner-wrap"><div className="spinner" /></div>
          ) : bookings.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>No bookings yet</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Customer</th><th>Date</th><th>Slot</th><th>Players</th><th>Equipment</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {bookings.map(b => (
                    <tr key={b.id}>
                      <td>
                        <div className="customer-cell">
                          <div className="avatar">{(b.customers?.name || 'U')[0].toUpperCase()}</div>
                          <div className="customer-info">
                            <div className="name">{b.customers?.name || '—'}</div>
                            <div className="detail">{b.customers?.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td>{formatDate(b.booking_date)}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={13} color="var(--gray-400)" />
                          {format12h(b.start_time)} – {format12h(b.end_time)}
                        </span>
                      </td>
                      <td>{b.num_players}</td>
                      <td>
                        {b.booking_items?.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                            {b.booking_items.map((bi) => (
                              <span key={bi.id} className="badge badge-blue" style={{ fontSize: '10px' }}>
                                {bi.sports_items?.name} (x{bi.quantity})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--gray-400)', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                      <td><strong>₹{parseFloat(b.total_amount).toLocaleString()}</strong></td>
                      <td>
                        {b.status === 'confirmed'
                          ? <span className="badge badge-green"><CheckCircle2 size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />confirmed</span>
                          : <span className="badge badge-red"><XCircle size={11} style={{ marginRight: 3, verticalAlign: 'middle' }} />cancelled</span>
                        }
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          {b.status === 'confirmed' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => handleCancel(b.id)} title="Cancel Booking">
                              <XCircle size={14} />
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b.id)} title="Permanent Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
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
