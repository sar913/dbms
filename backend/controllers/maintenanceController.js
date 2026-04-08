const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// GET all maintenance logs
const getMaintenance = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM maintenance ORDER BY logged_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create maintenance log
const createMaintenance = async (req, res) => {
  try {
    const { description, cost } = req.body;
    if (!description) return res.status(400).json({ error: 'Description is required' });

    const id = uuidv4();
    await db.query(
      'INSERT INTO maintenance (id, description, cost) VALUES (?, ?, ?)',
      [id, description, cost || 0]
    );

    const [newLog] = await db.query('SELECT * FROM maintenance WHERE id = ?', [id]);
    res.status(201).json(newLog[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE maintenance log
const deleteMaintenance = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM maintenance WHERE id = ?', [id]);
    res.json({ message: 'Log deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getMaintenance, createMaintenance, deleteMaintenance };
