const supabase = require('../config/supabase');

// GET all maintenance logs
const getMaintenance = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('maintenance')
      .select('*')
      .order('logged_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create maintenance log
const createMaintenance = async (req, res) => {
  try {
    const { description, cost } = req.body;

    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }

    const { data, error } = await supabase
      .from('maintenance')
      .insert([{ description, cost: cost || 0 }])
      .select()
      .single();

    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE maintenance log
const deleteMaintenance = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('maintenance')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Log deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getMaintenance, createMaintenance, deleteMaintenance };
