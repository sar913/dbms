const supabase = require('../config/db');

// GET generate business report stats
const getReportStats = async (req, res) => {
  try {
    const { start, end } = req.query;
    const turfId = req.headers['x-turf-id'];

    if (!turfId) return res.status(400).json({ error: 'turf_id is required' });
    if (!start || !end) {
      return res.status(400).json({ error: 'Start and end dates are required (YYYY-MM-DD)' });
    }

    const startDateTime = `${start} 00:00:00`;
    const endDateTime = `${end} 23:59:59`;

    // 1. Fetch Payments in range
    const { data: payments, error: pError } = await supabase
      .from('payments')
      .select('amount, method, paid_at')
      .eq('turf_id', turfId)
      .gte('paid_at', startDateTime)
      .lte('paid_at', endDateTime);

    if (pError) throw pError;

    // 2. Fetch Maintenance in range
    const { data: maintenance, error: mError } = await supabase
      .from('maintenance')
      .select('cost, logged_at')
      .eq('turf_id', turfId)
      .gte('logged_at', startDateTime)
      .lte('logged_at', endDateTime);

    if (mError) throw mError;

    // 3. Fetch Bookings in range
    const { data: bookings, error: bError } = await supabase
      .from('bookings')
      .select('status, booking_date, turf_price, player_fee, total_amount')
      .eq('turf_id', turfId)
      .gte('booking_date', start)
      .lte('booking_date', end);

    if (bError) throw bError;

    // --- Aggregation ---
    const totalRevenue = (payments || []).reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const totalMaintenance = (maintenance || []).reduce((sum, m) => sum + parseFloat(m.cost || 0), 0);
    const netProfit = totalRevenue - totalMaintenance;

    const dailyRevenueMap = {};
    (payments || []).forEach(p => {
      const pDate = new Date(p.paid_at);
      const date = new Date(pDate.getTime() - pDate.getTimezoneOffset() * 60000).toISOString().split('T')[0];
      dailyRevenueMap[date] = (dailyRevenueMap[date] || 0) + parseFloat(p.amount || 0);
    });
    const dailyRevenueTrend = Object.entries(dailyRevenueMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const statusCounts = (bookings || []).reduce((acc, b) => {
      acc[b.status] = (acc[b.status] || 0) + 1;
      return acc;
    }, {});

    const dailyBookingsMap = {};
    (bookings || []).forEach(b => {
      let dateRaw = b.booking_date;
      const date = dateRaw.split('T')[0];
      if (!dailyBookingsMap[date]) dailyBookingsMap[date] = { count: 0, amount: 0 };
      dailyBookingsMap[date].count += 1;
      dailyBookingsMap[date].amount += parseFloat(b.total_amount || 0);
    });
    
    const dailyBookings = Object.entries(dailyBookingsMap)
      .map(([date, data]) => ({ date, count: data.count, amount: data.amount }))
      .sort((a, b) => b.date.localeCompare(a.date));

    res.json({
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
      costs: { total: totalMaintenance, logsCount: maintenance.length },
      profit: { total: netProfit },
      bookings: { total: bookings.length, statusBreakdown: statusCounts },
      trends: { dailyRevenue: dailyRevenueTrend, dailyBookings: dailyBookings }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getReportStats };
