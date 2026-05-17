const supabase = require('../config/db');

// GET all customers
const getCustomers = async (req, res) => {
  try {
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('turf_id', turfId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create customer
const createCustomer = async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    const { data, error } = await supabase
      .from('customers')
      .insert([{ name, phone, email: email || null, turf_id: turfId }])
      .select();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Phone number already registered' });
      }
      throw error;
    }

    res.status(201).json(data[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE customer
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const turfId = req.headers['x-turf-id'];
    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });

    // Check if customer belongs to this turf
    const { data: customer, error: cError } = await supabase
      .from('customers')
      .select('id')
      .eq('id', id)
      .eq('turf_id', turfId)
      .single();

    if (cError || !customer) return res.status(404).json({ error: 'Customer not found' });

    // Check if customer has bookings
    const { data: bookings, error: bError } = await supabase
      .from('bookings')
      .select('id')
      .eq('customer_id', id)
      .limit(1);

    if (bError) throw bError;

    if (bookings.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete customer with active bookings'
      });
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)
      .eq('turf_id', turfId);

    if (error) throw error;
    res.json({ message: 'Customer deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getCustomers, createCustomer, deleteCustomer };
