const db = require('../config/db');

// GET all items
const getItems = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM sports_items ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create item
const createItem = async (req, res) => {
  try {
    const { name, price, quantity } = req.body;
    if (!name || price === undefined) return res.status(400).json({ error: 'Name and price are required' });

    const [result] = await db.query(
      'INSERT INTO sports_items (name, price, quantity) VALUES (?, ?, ?)',
      [name, parseFloat(price), parseInt(quantity) || 0]
    );

    const [newItems] = await db.query('SELECT * FROM sports_items WHERE name = ?', [name]);
    res.status(201).json(newItems[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM sports_items WHERE id = ?', [id]);
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({ error: 'Cannot delete item already used in bookings' });
    }
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getItems, createItem, deleteItem };
