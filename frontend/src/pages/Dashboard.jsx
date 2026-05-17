import { useEffect, useState } from 'react';
import {
  CalendarDays,
  DollarSign,
  TrendingUp,
  Download,
  Calendar,
  X,
  FileText,
  Loader2,
} from 'lucide-react';
import { getBookings, getPayments, getMaintenance, getReportStats, getCustomers } from '../services/api';
import { toast } from 'react-hot-toast';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b'];

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalBookings: 0,
    confirmedBookings: 0,
    cancelledBookings: 0,
    totalRevenue: 0,
    maintenanceCost: 0,
    totalCustomers: 0,
    nextBooking: null,
    recentBookings: [],
    recentPayments: [],
    dailyTrend: [],
  });
  const [loading, setLoading] = useState(true);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportRange, setReportRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [generating, setGenerating] = useState(false);

  const loadData = async () => {
    try {
      const [bookRes, payRes, mntRes, custRes] = await Promise.all([
        getBookings(),
        getPayments(),
        getMaintenance(),
        getCustomers(),
      ]);

      const bookings = bookRes.data || [];
      const payments = payRes.data || [];
      const maintenance = mntRes.data || [];

      // Process Trends (Last 7 days)
      const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      }).reverse();

      const dailyTrend = last7Days.map(date => ({
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: payments
          .filter(p => p.paid_at.startsWith(date))
          .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0)
      }));

      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      const currentTime = now.toTimeString().slice(0, 8);

      const nextBooking = bookings
        .filter(b => b.status === 'confirmed' && (b.booking_date > todayStr || (b.booking_date === todayStr && b.start_time > currentTime)))
        .sort((a, b) => a.booking_date.localeCompare(b.booking_date) || a.start_time.localeCompare(b.start_time))[0];

      setStats({
        totalBookings: bookings.length,
        confirmedBookings: bookings.filter(b => b.status === 'confirmed').length,
        cancelledBookings: bookings.filter(b => b.status === 'cancelled').length,
        totalRevenue: payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0),
        maintenanceCost: maintenance.reduce((s, m) => s + parseFloat(m.cost || 0), 0),
        totalCustomers: (custRes.data || []).length,
        nextBooking,
        recentBookings: bookings.slice(0, 5),
        recentPayments: payments.slice(0, 5),
        dailyTrend,
      });
    } catch (err) {
      // Handled silently to prevent UI disruption
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const res = await getReportStats(reportRange.start, reportRange.end);
      const data = res.data;

      const doc = new jsPDF();
      const primaryColor = [34, 197, 94]; // Lime 500

      // Header
      doc.setFillColor(249, 250, 251);
      doc.rect(0, 0, 210, 40, 'F');
      doc.setFontSize(22);
      doc.setTextColor(17, 24, 39);
      doc.text("TurfPro Business Analysis Report", 14, 25);

      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text(`Period: ${reportRange.start} to ${reportRange.end}`, 14, 33);
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 140, 33);

      // Executive Summary
      doc.setFontSize(16);
      doc.setTextColor(17, 24, 39);
      doc.text("Executive Summary", 14, 55);

      const summaryData = [
        ["Total Bookings", data.bookings.total.toString()],
        ["Total Maintenance Cost", `Rs. ${data.costs.total.toLocaleString()}`],
        ["Net Profit", `Rs. ${data.profit.total.toLocaleString()}`],
        ["Profit Margin", `${data.revenue.total ? ((data.profit.total / data.revenue.total) * 100).toFixed(1) : 0}%`],
        ["Total Revenue", `Rs. ${data.revenue.total.toLocaleString()}`],
      ];

      autoTable(doc, {
        startY: 60,
        body: summaryData,
        theme: 'plain',
        styles: { fontSize: 12, cellPadding: 5 },
        columnStyles: { 0: { fontStyle: 'bold', width: 80 } }
      });

      // Revenue by Method
      doc.setFontSize(16);
      doc.text("Revenue Breakdown", 14, doc.lastAutoTable.finalY + 20);
      const revenueByMethod = Object.entries(data.revenue.byMethod).map(([m, val]) => [m.toUpperCase(), `Rs. ${val.toLocaleString()}`]);
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 25,
        head: [['Payment Method', 'Amount']],
        body: revenueByMethod,
        headStyles: { fillColor: primaryColor }
      });

      // Top Daily Bookings
      doc.setFontSize(16);
      doc.text("Top Daily Bookings (Recent)", 14, doc.lastAutoTable.finalY + 20);
      const topBookings = data.trends.dailyBookings.slice(0, 3).map(b => {
        const [y, m, d] = b.date.split('-');
        const bd = new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        return [bd, b.count.toString(), `Rs. ${b.amount.toLocaleString()}`];
      });
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 25,
        head: [['Date', 'Bookings', 'Total Amount']],
        body: topBookings.length > 0 ? topBookings : [['—', '0', 'Rs. 0']],
        headStyles: { fillColor: primaryColor }
      });

      // Footer
      doc.setFontSize(10);
      doc.setTextColor(156, 163, 175);
      doc.text("Confidential Business Report - TurfPro Management System", 105, 285, { align: 'center' });

      toast.success("Business report generated successfully!");
      doc.save(`TurfPro_Report_${reportRange.start}_to_${reportRange.end}.pdf`);
      setShowReportModal(false);
    } catch (err) {
      toast.error("Failed to generate report: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const [activeKpi, setActiveKpi] = useState(0);

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const format12h = (time24) => {
    if (!time24) return '—';
    const [hours, mins] = time24.split(':');
    let h = parseInt(hours);
    const m = mins.slice(0, 2);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  };

  const handleKpiScroll = (e) => {
    const scrollLeft = e.target.scrollLeft;
    const width = e.target.offsetWidth;
    const index = Math.round(scrollLeft / width);
    setActiveKpi(index);
  };

  const kpis = [
    { Icon: CalendarDays, label: 'Total Bookings', value: stats.totalBookings, cls: 'green' },
    { Icon: TrendingUp, label: 'Customers', value: stats.totalCustomers, cls: 'orange' },
    { Icon: DollarSign, label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, cls: 'red' },
    { Icon: Calendar, label: 'Next Slot', value: stats.nextBooking ? stats.nextBooking.customers?.name : 'No Slot', cls: 'gold', isNext: true }
  ];

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2>Dashboard</h2>
          <p>Welcome back — here's your turf at a glance</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowReportModal(true)} aria-label="Generate Report">
          <FileText size={16} aria-hidden="true" /> <span className="desktop-only">Generate Report</span>
          <span className="mobile-only">Report</span>
        </button>
      </div>

      <div className="kpi-container mobile-only">
        <div className="kpi-grid" onScroll={handleKpiScroll}>
          {kpis.map(({ Icon, label, value, cls, isNext }) => (
            <div className={`kpi-card ${isNext ? 'highlight gold-border' : ''}`} key={label}>
              <div className={`kpi-icon ${cls}`}>
                <Icon size={22} strokeWidth={2} />
              </div>
              <div className="kpi-value" style={isNext ? { fontSize: '1.2rem', marginBottom: 4 } : {}}>{value}</div>
              <div className="kpi-label">{label}</div>
              {isNext && stats.nextBooking && (
                <div className="kpi-label" style={{ textTransform: 'none', color: 'var(--gray-400)', fontWeight: 500 }}>
                  {formatDate(stats.nextBooking.booking_date)} @ {format12h(stats.nextBooking.start_time)}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="kpi-dots">
          {kpis.map((_, i) => (
            <div key={i} className={`dot ${activeKpi === i ? 'dot--active' : ''}`} />
          ))}
        </div>
      </div>

      <div className="kpi-grid desktop-only">
        {kpis.map(({ Icon, label, value, cls, isNext }) => (
          <div className={`kpi-card ${isNext ? 'highlight gold-border' : ''}`} key={label}>
            <div className={`kpi-icon ${cls}`}>
              <Icon size={22} strokeWidth={2} />
            </div>
            <div className="kpi-value" style={isNext ? { fontSize: '1.2rem', marginBottom: 4 } : {}}>{value}</div>
            <div className="kpi-label">{label}</div>
            {isNext && stats.nextBooking && (
              <div className="kpi-label" style={{ textTransform: 'none', color: 'var(--gray-400)', fontWeight: 500 }}>
                {formatDate(stats.nextBooking.booking_date)} @ {format12h(stats.nextBooking.start_time)}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="recent-grid" style={{ gridTemplateColumns: '1fr', marginBottom: 24 }}>
        <div className="card" style={{ height: '400px' }}>
          <div className="card-header"><h3>Revenue Trend</h3></div>
          <div className="card-body chart-body">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.dailyTrend}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9ca3af' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}
                  formatter={(val) => [`₹${val.toLocaleString()}`, "Revenue"]}
                />
                <Area type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="recent-grid">
        <div className="card">
          <div className="card-header"><h3>Recent Bookings</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Customer</th><th>Date</th><th>Slot</th><th>Status</th></tr>
              </thead>
              <tbody>
                {stats.recentBookings.map(b => (
                  <tr key={b.id}>
                    <td>{b.customers?.name}</td>
                    <td>{formatDate(b.booking_date)}</td>
                    <td>{format12h(b.start_time)} – {format12h(b.end_time)}</td>
                    <td>
                      <span className={`badge ${b.status === 'confirmed' ? 'badge-green' : 'badge-red'}`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3>Recent Payments</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Customer</th><th>Amount</th><th>Method</th></tr>
              </thead>
              <tbody>
                {stats.recentPayments.map(p => (
                  <tr key={p.id}>
                    <td>{p.bookings?.customers?.name}</td>
                    <td><strong>₹{parseFloat(p.amount).toLocaleString()}</strong></td>
                    <td><span className="badge badge-blue">{p.method}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3>Generate Business Report</h3>
              <button className="modal-close" onClick={() => setShowReportModal(false)} aria-label="Close Modal"><X size={20} aria-hidden="true" /></button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <p style={{ fontSize: '14px', color: 'var(--gray-500)', marginBottom: '20px' }}>
                Select a date range to generate a comprehensive PDF summary of your turf performance.
              </p>
              <div className="form-group">
                <label htmlFor="startDate">Start Date</label>
                <input id="startDate" type="date" value={reportRange.start} onChange={e => setReportRange(p => ({ ...p, start: e.target.value }))} />
              </div>
              <div className="form-group">
                <label htmlFor="endDate">End Date</label>
                <input id="endDate" type="date" value={reportRange.end} onChange={e => setReportRange(p => ({ ...p, end: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowReportModal(false)}>Cancel</button>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleGenerateReport} disabled={generating}>
                  {generating ? <Loader2 size={16} className="spin-icon" /> : <Download size={16} />}
                  {generating ? "Generating..." : "Download PDF"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
