import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CreditCard,
  ShieldCheck,
  Wrench,
  Goal,
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Bookings from './pages/Bookings';
import Payments from './pages/Payments';
import SportsItems from './pages/SportsItems';
import Maintenance from './pages/Maintenance';
import './App.css';

const navItems = [
  { to: '/',            label: 'Dashboard',    Icon: LayoutDashboard },
  { to: '/customers',   label: 'Customers',    Icon: Users },
  { to: '/bookings',    label: 'Bookings',     Icon: CalendarDays },
  { to: '/payments',    label: 'Payments',     Icon: CreditCard },
  { to: '/items',       label: 'Items',        Icon: ShieldCheck },
  { to: '/maintenance', label: 'Maintenance',  Icon: Wrench },
];

function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <header className="navbar">
          <div className="navbar-brand">
            <div className="brand-icon-wrap">
              <Goal size={24} color="#fff" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="brand-title">TurfPro</h1>
              <p className="brand-sub">Management</p>
            </div>
          </div>
          
          <nav className="navbar-nav">
            {navItems.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}
              >
                <Icon size={18} strokeWidth={2} className="nav-icon" />
                <span className="nav-label">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="navbar-actions">
            {/* Optional: User profile or notifications could go here */}
            <div className="avatar">AD</div>
          </div>
        </header>

        <main className="main-content">
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/customers"   element={<Customers />} />
            <Route path="/bookings"    element={<Bookings />} />
            <Route path="/payments"    element={<Payments />} />
            <Route path="/items"       element={<SportsItems />} />
            <Route path="/maintenance" element={<Maintenance />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
