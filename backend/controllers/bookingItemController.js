const db = require('../config/db');

// GET items for a booking
const getBookingItems = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const [rows] = await db.query(
      `SELECT bi.*, si.name, si.price 
       FROM booking_items bi 
       JOIN sports_items si ON bi.item_id = si.id 
       WHERE bi.booking_id = ?`,
      [bookingId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create booking item
const createBookingItem = async (req, res) => {
  try {
    const { booking_id, item_id, quantity, unit_price } = req.body;
    await db.query(
      'INSERT INTO booking_items (booking_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
      [booking_id, item_id, quantity, unit_price]
    );
    res.status(201).json({ message: 'Item added to booking' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getBookingItems, createBookingItem };
