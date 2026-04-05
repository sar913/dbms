const supabase = require('../config/supabase');

// GET generate business report stats
const getReportStats = async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
      return res.status(400).json({ error: 'Start and end dates are required (YYYY-MM-DD)' });
    }

    // 1. Fetch Payments in range
    const { data: payments, error: payError } = await supabase
      .from('payments')
      .select('amount, method, paid_at')
      .gte('paid_at', `${start}T00:00:00Z`)
      .lte('paid_at', `${end}T23:59:59Z`);

    if (payError) throw payError;

    // 2. Fetch Maintenance in range
    const { data: maintenance, error: mntError } = await supabase
      .from('maintenance')
      .select('cost, logged_at')
      .gte('logged_at', `${start}T00:00:00Z`)
      .lte('logged_at', `${end}T23:59:59Z`);

    if (mntError) throw mntError;

    // 3. Fetch Bookings in range (for status breakdown)
    const { data: bookings, error: bookError } = await supabase
      .from('bookings')
      .select('status, booking_date, turf_price, player_fee, total_amount')
      .gte('booking_date', start)
      .lte('booking_date', end);

    if (bookError) throw bookError;

    // --- Aggregation ---
    const totalRevenue = payments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const totalMaintenance = maintenance.reduce((sum, m) => sum + parseFloat(m.cost || 0), 0);
    const netProfit = totalRevenue - totalMaintenance;

    // Daily Revenue Breakdown (for Trend Chart)
    const dailyRevenueMap = {};
    payments.forEach(p => {
      const date = p.paid_at.split('T')[0];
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
        dailyRevenue: dailyRevenueTrend
      }
    };

    res.json(reportSummary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getReportStats };
