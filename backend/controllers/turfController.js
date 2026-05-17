const supabase = require('../config/db');

// GET turf settings
const getSettings = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('turfs')
      .select('name, hourly_rate, enable_per_person_fee, per_person_fee, enable_item_charges')
      .eq('id', turfId)
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE turf settings
const updateSettings = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    const { hourly_rate, enable_per_person_fee, per_person_fee, enable_item_charges, name } = req.body;

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('turfs')
      .update({
        name,
        hourly_rate: parseFloat(hourly_rate),
        enable_per_person_fee,
        per_person_fee: parseFloat(per_person_fee),
        enable_item_charges
      })
      .eq('id', turfId)
      .select();

    if (error) throw error;
    res.json({ message: 'Settings updated successfully', data: data[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getSettings, updateSettings };
