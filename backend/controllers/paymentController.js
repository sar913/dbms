const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// GET all payments
const getPayments = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT p.*, 
             b.booking_date, b.start_time, b.end_time,
             c.name as customer_name, c.phone as customer_phone
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN customers c ON b.customer_id = c.id
      ORDER BY p.paid_at DESC
    `);

    // Standardize structure for frontend
    const enrichedPayments = rows.map(p => ({
      ...p,
      bookings: {
        booking_date: p.booking_date,
        start_time: p.start_time,
        end_time: p.end_time,
        customers: {
          name: p.customer_name,
          phone: p.customer_phone
        }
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
    if (!booking_id || !amount) {
      return res.status(400).json({ error: 'booking_id and amount are required' });
    }

    const id = uuidv4();
    await db.query(
      'INSERT INTO payments (id, booking_id, amount, method) VALUES (?, ?, ?, ?)',
      [id, booking_id, amount, method || 'cash']
    );

    const [newPay] = await db.query('SELECT * FROM payments WHERE id = ?', [id]);
    res.status(201).json(newPay[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE payment
const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM payments WHERE id = ?', [id]);
    res.json({ message: 'Payment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getPayments, createPayment, deletePayment };
