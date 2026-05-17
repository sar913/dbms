const supabase = require('../config/db');

// GET all maintenance logs
const getMaintenance = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('maintenance')
      .select('*')
      .eq('turf_id', turfId)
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
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!description) return res.status(400).json({ error: 'Description is required' });

    const { data, error } = await supabase
      .from('maintenance')
      .insert([{ description, cost: cost || 0, turf_id: turfId }])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE maintenance log
const deleteMaintenance = async (req, res) => {
  try {
    const { id } = req.params;
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { error } = await supabase
      .from('maintenance')
      .delete()
      .eq('id', id)
      .eq('turf_id', turfId);

    if (error) throw error;
    res.json({ message: 'Log deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getMaintenance, createMaintenance, deleteMaintenance };
