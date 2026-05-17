const supabase = require('../config/db');

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const { data, error } = await supabase
      .from('turfs')
      .select('*')
      .eq('username', username)
      .eq('password', password)
      .single();

    if (error || !data) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // In a real app, we would return a JWT. 
    // For this implementation, we return the turf object including the ID.
    res.json({
      message: 'Login successful',
      turf: {
        id: data.id,
        name: data.name,
        username: data.username
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { login };
