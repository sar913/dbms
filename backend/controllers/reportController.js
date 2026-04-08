const db = require('../config/db');

// GET generate business report stats
const getReportStats = async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
      return res.status(400).json({ error: 'Start and end dates are required (YYYY-MM-DD)' });
    }

    // MySQL range queries use the date string directly or with STR_TO_DATE (MySQL is good with YYYY-MM-DD)
    
    // 1. Fetch Payments in range
    const [payments] = await db.query(
      'SELECT amount, method, paid_at FROM payments WHERE paid_at BETWEEN ? AND ?',
      [`${start} 00:00:00`, `${end} 23:59:59`]
    );

    // 2. Fetch Maintenance in range
    const [maintenance] = await db.query(
      'SELECT cost, logged_at FROM maintenance WHERE logged_at BETWEEN ? AND ?',
      [`${start} 00:00:00`, `${end} 23:59:59`]
    );

    // 3. Fetch Bookings in range (for status breakdown)
    const [bookings] = await db.query(
      'SELECT status, booking_date, turf_price, player_fee, total_amount FROM bookings WHERE booking_date BETWEEN ? AND ?',
      [start, end]
    );

    // --- Aggregation in JS (keeps consistency with previous implementation) ---
    const totalRevenue = payments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const totalMaintenance = maintenance.reduce((sum, m) => sum + parseFloat(m.cost || 0), 0);
    const netProfit = totalRevenue - totalMaintenance;

    // Daily Revenue Breakdown (for Trend Chart)
    const dailyRevenueMap = {};
    payments.forEach(p => {
      // padLeft/split for date consistency
      const pDate = new Date(p.paid_at);
      const date = new Date(pDate.getTime() - pDate.getTimezoneOffset() * 60000).toISOString().split('T')[0];
      dailyRevenueMap[date] = (dailyRevenueMap[date] || 0) + parseFloat(p.amount || 0);
    });
    const dailyRevenueTrend = Object.entries(dailyRevenueMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Booking Status Distribution
    const statusCounts = bookings.reduce((acc, b) => {
      acc[b.status] = (acc[b.status] || 0) + 1;
      return acc;
    }, {});

    // Daily Bookings Breakdown
    const dailyBookingsMap = {};
    bookings.forEach(b => {
      let dateRaw = b.booking_date;
      const date = dateRaw instanceof Date 
        ? new Date(dateRaw.getTime() - dateRaw.getTimezoneOffset() * 60000).toISOString().split('T')[0] 
        : dateRaw.split('T')[0];
      if (!dailyBookingsMap[date]) dailyBookingsMap[date] = { count: 0, amount: 0 };
      dailyBookingsMap[date].count += 1;
      dailyBookingsMap[date].amount += parseFloat(b.total_amount || 0);
    });
    
    // Sort descending by date
    const dailyBookings = Object.entries(dailyBookingsMap)
      .map(([date, data]) => ({ date, count: data.count, amount: data.amount }))
      .sort((a, b) => b.date.localeCompare(a.date));

    // Summary Statistics
    const reportSummary = {
      period: { start, end },
      revenue: {
        total: totalRevenue,
        paymentsCount: payments.length,
        averagePayment: payments.length ? totalRevenue / payments.length : 0,
        byMethod: payments.reduce((acc, p) => {
          acc[p.method] = (acc[p.method] || 0) + parseFloat(p.amount || 0);
          return acc;
        }, {})
      },
      costs: {
        total: totalMaintenance,
        logsCount: maintenance.length
      },
      profit: {
        total: netProfit
      },
      bookings: {
        total: bookings.length,
        statusBreakdown: statusCounts
      },
      trends: {
        dailyRevenue: dailyRevenueTrend,
        dailyBookings: dailyBookings
      }
    };

    res.json(reportSummary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getReportStats };
