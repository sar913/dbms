const supabase = require('../config/supabase');

// GET booking items by bookingId
const getBookingItems = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { data, error } = await supabase
      .from('booking_items')
      .select('*, sports_items(id, name, price)')
      .eq('booking_id', bookingId);

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST attach item to booking
const createBookingItem = async (req, res) => {
  try {
    const { booking_id, item_id, quantity, unit_price } = req.body;

    if (!booking_id || !item_id) {
      return res.status(400).json({ error: 'booking_id and item_id are required' });
    }

    const { data, error } = await supabase
      .from('booking_items')
      .insert([{ booking_id, item_id, quantity: quantity || 1, unit_price }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getBookingItems, createBookingItem };
