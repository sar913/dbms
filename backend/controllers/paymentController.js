const supabase = require('../config/db');

// GET all payments
const getPayments = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('payments')
      .select('*, bookings(booking_date, start_time, end_time, customers(name, phone))')
      .eq('turf_id', turfId)
      .order('paid_at', { ascending: false });

    if (error) throw error;

    const enrichedPayments = data.map(p => ({
      ...p,
      bookings: p.bookings || {
        booking_date: null,
        start_time: null,
        end_time: null,
        customers: { name: 'N/A', phone: 'N/A' }
      }
    }));

    res.json(enrichedPayments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create payment
const createPayment = async (req, res) => {
  try {
    const { booking_id, amount, method } = req.body;
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!booking_id || !amount) {
      return res.status(400).json({ error: 'booking_id and amount are required' });
    }

    const { data, error } = await supabase
      .from('payments')
      .insert([{ booking_id, amount, method: method || 'cash', turf_id: turfId }])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE payment
const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('id', id)
      .eq('turf_id', turfId);

    if (error) throw error;
    res.json({ message: 'Payment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getPayments, createPayment, deletePayment };
