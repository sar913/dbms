const supabase = require('../config/supabase');

// GET all customers
const getCustomers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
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

    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }

    const { data, error } = await supabase
      .from('customers')
      .insert([{ name, phone, email }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Phone number already registered' });
      }
      throw error;
    }

    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE customer
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if customer has bookings
    const { data: bookings, error: bookError } = await supabase
      .from('bookings')
      .select('id')
      .eq('customer_id', id)
      .limit(1);

    if (bookError) throw bookError;
    if (bookings.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete customer with active bookings',
        message: 'Please cancel or delete all bookings for this customer first.' 
      });
    }

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ message: 'Customer deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getCustomers, createCustomer, deleteCustomer };
