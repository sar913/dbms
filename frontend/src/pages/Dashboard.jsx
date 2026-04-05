import { useEffect, useState, useMemo } from 'react';
import {
  CalendarDays,
  DollarSign,
  BarChart3,
  Wrench,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Download,
  Calendar,
  X,
  FileText,
  Loader2,
} from 'lucide-react';
import { getBookings, getPayments, getMaintenance, getReportStats } from '../services/api';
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
    totalRevenue: 0,
    maintenanceCost: 0,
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
      const [bookRes, payRes, mntRes] = await Promise.all([
        getBookings(),
        getPayments(),
        getMaintenance(),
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

      setStats({
        totalBookings: bookings.length,
        confirmedBookings: bookings.filter(b => b.status === 'confirmed').length,
        totalRevenue: payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0),
        maintenanceCost: maintenance.reduce((s, m) => s + parseFloat(m.cost || 0), 0),
        recentBookings: bookings.slice(0, 5),
        recentPayments: payments.slice(0, 5),
        dailyTrend,
      });
    } catch (err) {
      console.error(err);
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
        ["Total Revenue", `Rs. ${data.revenue.total.toLocaleString()}`],
        ["Total Maintenance Cost", `Rs. ${data.costs.total.toLocaleString()}`],
        ["Net Profit", `Rs. ${data.profit.total.toLocaleString()}`],
        ["Profit Margin", `${data.revenue.total ? ((data.profit.total / data.revenue.total) * 100).toFixed(1) : 0}%`],
        ["Total Bookings", data.bookings.total.toString()],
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

      // Footer

      // Footer
      doc.setFontSize(10);
      doc.setTextColor(156, 163, 175);
      doc.text("Confidential Business Report - TurfPro Management System", 105, 285, { align: 'center' });

      doc.save(`TurfPro_Report_${reportRange.start}_to_${reportRange.end}.pdf`);
      setShowReportModal(false);
    } catch (err) {
      alert("Failed to generate report: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;

  const kpis = [
    { Icon: CalendarDays, label: 'Total Bookings', value: stats.totalBookings, sub: `${stats.confirmedBookings} confirmed`, cls: 'green' },
    { Icon: DollarSign, label: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, sub: 'from payments', cls: 'blue' },
    { Icon: TrendingUp, label: 'Net Profit', value: `₹${(stats.totalRevenue - stats.maintenanceCost).toLocaleString()}`, sub: 'Rev - Cost', cls: 'orange' },
    { Icon: Wrench, label: 'Maintenance', value: `₹${stats.maintenanceCost.toLocaleString()}`, sub: 'total logged', cls: 'red' },
  ];

  return (
    <div className="page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Dashboard</h2>
          <p>Welcome back — here's your turf at a glance</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowReportModal(true)}>
          <FileText size={16} /> Generate Report
        </button>
      </div>

      <div className="kpi-grid">
        {kpis.map(({ Icon, label, value, sub, cls }) => (
          <div className="kpi-card" key={label}>
            <div className={`kpi-icon ${cls}`}>
              <Icon size={22} strokeWidth={2} />
            </div>
            <div className="kpi-value">{value}</div>
            <div className="kpi-label">{label}</div>
            <div className="kpi-sub">{sub}</div>
          </div>
        ))}
      </div>

      <div className="recent-grid" style={{ gridTemplateColumns: '1fr', marginBottom: 24 }}>
        <div className="card" style={{ height: '400px' }}>
          <div className="card-header"><h3>Revenue Trend (Last 7 Days)</h3></div>
          <div className="card-body" style={{ height: '320px', padding: '10px 40px' }}>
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
                    <td>{b.booking_date}</td>
                    <td>{b.start_time?.slice(0, 5)}–{b.end_time?.slice(0, 5)}</td>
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
              <button className="modal-close" onClick={() => setShowReportModal(false)}><X size={20} /></button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <p style={{ fontSize: '14px', color: 'var(--gray-500)', marginBottom: '20px' }}>
                Select a date range to generate a comprehensive PDF summary of your turf performance.
              </p>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={reportRange.start} onChange={e => setReportRange(p => ({ ...p, start: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={reportRange.end} onChange={e => setReportRange(p => ({ ...p, end: e.target.value }))} />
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
