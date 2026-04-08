const db = require('../config/db');

// GET all customers
const getCustomers = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM customers ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create customer
const createCustomer = async (req, res) => {
  try {
    const { name, phone, email } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    const [result] = await db.query(
      'INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)',
      [name, phone, email || null]
    );

    // Fetch the created customer
    const [rows] = await db.query('SELECT * FROM customers WHERE phone = ?', [phone]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Phone number already registered' });
    }
    res.status(500).json({ error: err.message });
  }
};

// DELETE customer
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if customer has bookings
    const [bookings] = await db.query('SELECT id FROM bookings WHERE customer_id = ? LIMIT 1', [id]);

    if (bookings.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete customer with active bookings',
        message: 'Please cancel or delete all bookings for this customer first.' 
      });
    }

    await db.query('DELETE FROM customers WHERE id = ?', [id]);
    res.json({ message: 'Customer deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getCustomers, createCustomer, deleteCustomer };
