const supabase = require('../config/db');

// GET items for a booking
const getBookingItems = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { data, error } = await supabase
      .from('booking_items')
      .select('*, sports_items(name, price)')
      .eq('booking_id', bookingId);

    if (error) throw error;

    // Flatten for frontend consistency if needed
    const enriched = data.map(item => ({
      ...item,
      name: item.sports_items?.name,
      price: item.sports_items?.price
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create booking item
const createBookingItem = async (req, res) => {
  try {
    const { booking_id, item_id, quantity, unit_price } = req.body;
    const { data, error } = await supabase
      .from('booking_items')
      .insert([{ booking_id, item_id, quantity, unit_price }])
      .select();

    if (error) throw error;
    res.status(201).json({ message: 'Item added to booking', data: data[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getBookingItems, createBookingItem };
