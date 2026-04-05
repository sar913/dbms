const supabase = require('../config/supabase');

// GET all payments
const getPayments = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*, bookings(id, booking_date, start_time, end_time, total_amount, customers(name, phone))')
      .order('paid_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create payment
const createPayment = async (req, res) => {
  try {
    const { booking_id, amount, method } = req.body;

    if (!booking_id || !amount) {
      return res.status(400).json({ error: 'booking_id and amount are required' });
    }

    // Verify booking exists
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, total_amount')
      .eq('id', booking_id)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const { data, error } = await supabase
      .from('payments')
      .insert([{ booking_id, amount, method: method || 'cash' }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE payment
const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Payment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getPayments, createPayment, deletePayment };
