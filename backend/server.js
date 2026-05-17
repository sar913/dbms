require('dotenv').config();
const express = require('express');
const cors = require('cors');

const customerRoutes = require('./routes/customers');
const bookingRoutes = require('./routes/bookings');
const itemRoutes = require('./routes/items');
const bookingItemRoutes = require('./routes/bookingItems');
const paymentRoutes = require('./routes/payments');
const maintenanceRoutes = require('./routes/maintenance');
const reportRoutes = require('./routes/reports');
const authRoutes = require('./routes/auth');
const turfRoutes = require('./routes/turfSettings');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/customers', customerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/booking-items', bookingItemRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/turfs', turfRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', database: 'supabase' });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Supabase Backend running on http://localhost:${PORT}`);
});
