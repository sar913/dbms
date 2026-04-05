const supabase = require('../config/supabase');

// Check slot availability
const checkAvailability = async (booking_date, start_time, end_time, excludeId = null) => {
  let query = supabase
    .from('bookings')
    .select('id, start_time, end_time')
    .eq('booking_date', booking_date)
    .neq('status', 'cancelled')
    .lt('start_time', end_time)
    .gt('end_time', start_time);

  if (excludeId) {
    query = query.neq('id', excludeId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

// GET all bookings
const getBookings = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        customers (id, name, phone, email),
        booking_items (
          id, quantity, unit_price,
          sports_items (id, name, price)
        )
      `)
      .order('booking_date', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create booking
const createBooking = async (req, res) => {
  try {
    const {
      customer_id,
      booking_date,
      start_time,
      end_time,
      num_players,
      turf_price,
      player_fee,
      items = []
    } = req.body;

    if (!customer_id || !booking_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'customer_id, booking_date, start_time, end_time are required' });
    }

    // Check for overlapping bookings
    const overlapping = await checkAvailability(booking_date, start_time, end_time);
    if (overlapping.length > 0) {
      return res.status(409).json({
        error: 'Slot not available',
        message: `This time slot is already booked. Conflicting booking: ${overlapping[0].start_time} - ${overlapping[0].end_time}`
      });
    }

    // Calculate duration in hours
    const start = new Date(`1970-01-01T${start_time}:00`);
    const end = new Date(`1970-01-01T${end_time}:00`);
    const durationHours = (end - start) / (1000 * 60 * 60);

    if (durationHours <= 0) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    // Calculate totals
    const final_turf_price = durationHours * parseFloat(turf_price || 100);
    const final_player_fee = parseInt(num_players || 1) * parseFloat(player_fee || 30);
    const itemsTotal = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    const total_amount = final_turf_price + final_player_fee + itemsTotal;

    // Insert booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .insert([{
        customer_id,
        booking_date,
        start_time,
        end_time,
        num_players: num_players || 1,
        turf_price: final_turf_price,
        player_fee: final_player_fee,
        total_amount,
        status: 'confirmed'
      }])
      .select()
      .single();

    if (bookingError) throw bookingError;

    // Insert booking items if any
    if (items.length > 0) {
      const bookingItems = items.map(item => ({
        booking_id: booking.id,
        item_id: item.item_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }));

      const { error: itemsError } = await supabase
        .from('booking_items')
        .insert(bookingItems);

      if (itemsError) throw itemsError;
    }

    res.status(201).json({ ...booking, booking_items: items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET check slot availability
const checkSlot = async (req, res) => {
  try {
    const { booking_date, start_time, end_time } = req.query;

    if (!booking_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'booking_date, start_time, end_time are required' });
    }

    const overlapping = await checkAvailability(booking_date, start_time, end_time);
    res.json({ available: overlapping.length === 0, conflicts: overlapping });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH cancel booking
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE booking
const deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete associated payments and booking items first (manual cascade since we use supabase-js)
    await supabase.from('payments').delete().eq('booking_id', id);
    await supabase.from('booking_items').delete().eq('booking_id', id);

    const { error } = await supabase
      .from('bookings')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Booking deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getBookings,
  createBooking,
  checkSlot,
  cancelBooking,
  deleteBooking
};
