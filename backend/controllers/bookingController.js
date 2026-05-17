const supabase = require('../config/db');

// Check slot availability
const checkAvailability = async (booking_date, start_time, end_time, turfId, excludeId = null) => {
  let query = supabase
    .from('bookings')
    .select('id, start_time, end_time')
    .eq('turf_id', turfId)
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
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        customers(*),
        booking_items(
          *,
          sports_items(*)
        )
      `)
      .eq('turf_id', turfId)
      .order('booking_date', { ascending: false })
      .order('start_time', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create booking
const createBooking = async (req, res) => {
  let createdBookingId = null;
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
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!customer_id || !booking_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'customer_id, booking_date, start_time, end_time are required' });
    }

    // Check for overlapping bookings
    const overlapping = await checkAvailability(booking_date, start_time, end_time, turfId);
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

    if (durationHours <= 0) return res.status(400).json({ error: 'End time must be after start time' });

    // Fetch Turf Settings for Pricing
    const { data: turf, error: turfErr } = await supabase
      .from('turfs')
      .select('hourly_rate, enable_per_person_fee, per_person_fee, enable_item_charges')
      .eq('id', turfId)
      .single();

    if (turfErr) throw turfErr;

    // Calculate totals based on settings
    const final_turf_price = durationHours * parseFloat(turf.hourly_rate || 1000);
    
    let final_player_fee = 0;
    if (turf.enable_per_person_fee) {
      final_player_fee = parseInt(num_players || 1) * parseFloat(turf.per_person_fee || 50);
    }

    let itemsTotal = 0;
    if (turf.enable_item_charges) {
      itemsTotal = items.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    }

    const total_amount = final_turf_price + final_player_fee + itemsTotal;

    const { data: bookingData, error: bookingError } = await supabase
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
        status: 'confirmed',
        turf_id: turfId
      }])
      .select();

    if (bookingError) throw bookingError;
    const newBooking = bookingData[0];
    createdBookingId = newBooking.id;

    if (items.length > 0) {
      const bookingItems = items.map(item => ({
        booking_id: createdBookingId,
        item_id: item.item_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }));

      const { error: itemsError } = await supabase
        .from('booking_items')
        .insert(bookingItems);

      if (itemsError) {
        await supabase.from('bookings').delete().eq('id', createdBookingId);
        throw itemsError;
      }
    }

    res.status(201).json({ ...newBooking, items_count: items.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET check slot availability
const checkSlot = async (req, res) => {
  try {
    const { booking_date, start_time, end_time } = req.query;
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!booking_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'booking_date, start_time, end_time are required' });
    }

    const overlapping = await checkAvailability(booking_date, start_time, end_time, turfId);
    res.json({ available: overlapping.length === 0, conflicts: overlapping });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PATCH cancel booking
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .eq('turf_id', turfId);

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
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    await supabase.from('payments').delete().eq('booking_id', id).eq('turf_id', turfId);
    
    const { error } = await supabase.from('bookings').delete().eq('id', id).eq('turf_id', turfId);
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
