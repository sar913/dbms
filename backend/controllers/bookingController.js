const db = require('../config/db');

// Check slot availability
const checkAvailability = async (booking_date, start_time, end_time, excludeId = null) => {
  let query = `
    SELECT id, start_time, end_time 
    FROM bookings 
    WHERE booking_date = ? 
    AND status != 'cancelled' 
    AND start_time < ? 
    AND end_time > ?`;
  
  const params = [booking_date, end_time, start_time];

  if (excludeId) {
    query += ' AND id != ?';
    params.push(excludeId);
  }

  const [rows] = await db.query(query, params);
  return rows;
};

// GET all bookings
const getBookings = async (req, res) => {
  try {
    const [bookings] = await db.query(`
      SELECT b.*, 
             c.name as customer_name, c.phone as customer_phone, c.email as customer_email
      FROM bookings b
      JOIN customers c ON b.customer_id = c.id
      ORDER BY b.booking_date DESC, b.start_time ASC
    `);

    // Fetch items for each booking (In a production app, we'd use a single join or batch query, 
    // but for this migration we'll keep it simple for now)
    const enrichedBookings = await Promise.all(bookings.map(async (b) => {
      const [items] = await db.query(`
        SELECT bi.*, si.name as item_name, si.price as item_price
        FROM booking_items bi
        JOIN sports_items si ON bi.item_id = si.id
        WHERE bi.booking_id = ?
      `, [b.id]);

      return {
        ...b,
        customers: {
          id: b.customer_id,
          name: b.customer_name,
          phone: b.customer_phone,
          email: b.customer_email
        },
        booking_items: items.map(it => ({
          ...it,
          sports_items: {
            id: it.item_id,
            name: it.item_name,
            price: it.item_price
          }
        }))
      };
    }));

    res.json(enrichedBookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create booking
const createBooking = async (req, res) => {
  const connection = await db.getConnection();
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

    await connection.beginTransaction();

    const { v4: uuidv4 } = require('uuid');
    const bookingId = uuidv4();

    // Single Insert booking with manual ID
    await connection.query(`
      INSERT INTO bookings (id, customer_id, booking_date, start_time, end_time, num_players, turf_price, player_fee, total_amount, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
    `, [bookingId, customer_id, booking_date, start_time, end_time, num_players || 1, final_turf_price, final_player_fee, total_amount]);


    // Insert booking items if any
    if (items.length > 0) {
      for (const item of items) {
        await connection.query(
          'INSERT INTO booking_items (booking_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
          [bookingId, item.item_id, item.quantity, item.unit_price]
        );
      }
    }

    await connection.commit();
    res.status(201).json({ id: bookingId, ...req.body, total_amount });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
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
    await db.query('UPDATE bookings SET status = ? WHERE id = ?', ['cancelled', id]);
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE booking
const deleteBooking = async (req, res) => {
  try {
    const { id } = req.params;

    // MySQL handles cascade via schema (ON DELETE CASCADE), 
    // but payments might be RESTRICT. Let's check schema.
    // In our schema: payments references bookings ON DELETE RESTRICT.
    // So we must delete payments manually.
    await db.query('DELETE FROM payments WHERE booking_id = ?', [id]);
    
    // booking_items is ON DELETE CASCADE, so it's automatic.
    await db.query('DELETE FROM bookings WHERE id = ?', [id]);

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
