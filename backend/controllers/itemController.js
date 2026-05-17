const supabase = require('../config/db');

// GET all items
const getItems = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('sports_items')
      .select('*')
      .eq('turf_id', turfId)
      .order('name', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create item
const createItem = async (req, res) => {
  try {
    const { name, price, quantity } = req.body;
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!name || price === undefined) return res.status(400).json({ error: 'Name and price are required' });

    const { data, error } = await supabase
      .from('sports_items')
      .insert([{ 
        name, 
        price: parseFloat(price), 
        quantity: parseInt(quantity) || 0,
        turf_id: turfId
      }])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { error } = await supabase
      .from('sports_items')
      .delete()
      .eq('id', id)
      .eq('turf_id', turfId);

    if (error) {
      if (error.code === '23503') {
        return res.status(400).json({ error: 'Cannot delete item already used in bookings' });
      }
      throw error;
    }
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getItems, createItem, deleteItem };
