const supabase = require('../config/supabase');

// GET all sports items
const getItems = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('sports_items')
      .select('*')
      .order('name');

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

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'Name and price are required' });
    }

    const { data, error } = await supabase
      .from('sports_items')
      .insert([{ name, price, quantity: quantity || 1 }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE item
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('sports_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getItems, createItem, deleteItem };
