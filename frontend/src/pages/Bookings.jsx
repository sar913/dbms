import { useEffect, useState, useCallback } from 'react';
import {
  CalendarPlus,
  CalendarDays,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Loader2,
  Trash2,
  Search,
} from 'lucide-react';
import { getBookings, createBooking, cancelBooking, deleteBooking, checkSlot, getCustomers, getItems } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Bookings() {
  const [turfSettings, setTurfSettings] = useState({
    hourly_rate: 1000,
    enable_per_person_fee: true,
    per_person_fee: 50,
    enable_item_charges: true
  });
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [slotStatus, setSlotStatus] = useState(null);
  const [checkingSlot, setCheckingSlot] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBookings = bookings.filter(b => 
    (b.customers?.name && b.customers.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (b.customers?.phone && b.customers.phone.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (b.booking_date && b.booking_date.includes(searchQuery))
  );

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
      const { getTurfSettings } = await import('../services/api');
      const [bRes, cRes, iRes, sRes] = await Promise.all([
        getBookings(), 
        getCustomers(), 
        getItems(),
        getTurfSettings()
      ]);
      setBookings(bRes.data || []);
      setCustomers(cRes.data || []);
      setItems(iRes.data || []);
      setTurfSettings(sRes.data);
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
    if (!turfSettings.enable_item_charges) return 0;
    const qty = form.selectedItems[it.id] || 0;
    return sum + qty * parseFloat(it.price);
  }, 0);

  const turfPriceCalc = turfSettings.hourly_rate * duration;
  const playerFeeCalc = turfSettings.enable_per_person_fee ? (parseInt(form.num_players) * turfSettings.per_person_fee) : 0;
  const total = turfPriceCalc + playerFeeCalc + (turfSettings.enable_item_charges ? itemsTotal : 0);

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
    
    // Detailed Validation
    if (!form.customer_id) { toast.error('Please select a customer.'); return; }
    if (!form.booking_date || !form.start_time || !form.end_time) { toast.error('Date and time are required.'); return; }
    
    const today = new Date().toISOString().split('T')[0];
    if (form.booking_date < today) {
      toast.error('Booking date cannot be in the past.');
      return;
    }

    if (form.start_time >= form.end_time) {
      toast.error('End time must be after start time.');
      return;
    }

    if (slotStatus === 'unavailable') { toast.error('This slot is already booked.'); return; }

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
        items: itemsPayload,
      });
      toast.success('Booking created successfully!');
      setForm({ customer_id: '', booking_date: '', start_time: '', end_time: '', num_players: 1, selectedItems: {} });
      setSlotStatus(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to create booking');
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
    try { 
      await cancelBooking(id); 
      toast.success('Booking cancelled successfully!');
      load(); 
    } catch { 
      toast.error('Failed to cancel booking'); 
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('HARD DELETE: This will permanently remove the booking and all its associated items/payments. Continue?')) return;
    try {
      await deleteBooking(id);
      toast.success('Booking permanently deleted!');
      load();
    } catch { 
      toast.error('Failed to delete booking'); 
    }
  };

  return (
    <div className="page">
      <div className="two-col">
        <div>
          <div className="card">
            <div className="card-header">
              <h3>New Booking</h3>
              <CalendarPlus size={18} color="var(--green-600)" />
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="customer">Customer *</label>
                  <select id="customer" value={form.customer_id} onChange={e => setForm(p => ({ ...p, customer_id: e.target.value }))}>
                    <option value="">— Select customer —</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="bookingDate">Booking Date *</label>
                  <input id="bookingDate" type="date" value={form.booking_date} min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm(p => ({ ...p, booking_date: e.target.value }))} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="startTime">Start Time *</label>
                    <input id="startTime" type="time" step="1800" value={form.start_time} onChange={e => setForm(p => ({ ...p, start_time: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="endTime">End Time *</label>
                    <input id="endTime" type="time" step="1800" value={form.end_time} onChange={e => setForm(p => ({ ...p, end_time: e.target.value }))} />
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
                  <label htmlFor="numPlayers">Number of Players</label>
                  <input id="numPlayers" type="number" min={1} max={22} value={form.num_players}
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
                    <span>Turf Fee ({duration} hr)</span>
                    <span>₹{turfPriceCalc}</span>
                  </div>
                  {turfSettings.enable_per_person_fee && (
                    <div className="price-row">
                      <span>Players ({form.num_players})</span>
                      <span>₹{playerFeeCalc}</span>
                    </div>
                  )}
                  {turfSettings.enable_item_charges && itemsTotal > 0 && (
                    <div className="price-row">
                      <span>Items</span>
                      <span>₹{itemsTotal}</span>
                    </div>
                  )}
                  <div className="price-row total">
                    <span>Total</span>
                    <span>₹{total}</span>
                  </div>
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
            <span className="badge badge-green">{filteredBookings.length} total</span>
          </div>
          
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--gray-100)' }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--gray-400)' }} />
              <input
                type="text"
                placeholder="Search by customer name, phone, or date..."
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
          ) : filteredBookings.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={40} strokeWidth={1.5} color="var(--gray-300)" />
              <p>{searchQuery ? 'No matching bookings found' : 'No bookings yet'}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Customer</th><th>Date</th><th>Slot</th><th>Players</th><th>Equipment</th><th>Total</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {filteredBookings.map(b => (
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
                            <button className="btn btn-secondary btn-sm" onClick={() => handleCancel(b.id)} title="Cancel Booking" aria-label={`Cancel booking for ${b.customers?.name}`}>
                              <XCircle size={14} aria-hidden="true" />
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b.id)} title="Permanent Delete" aria-label={`Permanently delete booking for ${b.customers?.name}`}>
                            <Trash2 size={14} aria-hidden="true" />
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
