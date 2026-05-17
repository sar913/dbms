import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CreditCard,
  ShieldCheck,
  Wrench,
  Goal,
  LogOut,
  Settings as SettingsIcon,
  Menu,
  X
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Bookings from './pages/Bookings';
import Payments from './pages/Payments';
import SportsItems from './pages/SportsItems';
import Maintenance from './pages/Maintenance';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { Toaster } from 'react-hot-toast';
import './App.css';

const navItems = [
  { to: '/',            label: 'Dashboard',    Icon: LayoutDashboard },
  { to: '/customers',   label: 'Customers',    Icon: Users },
  { to: '/bookings',    label: 'Bookings',     Icon: CalendarDays },
  { to: '/payments',    label: 'Payments',     Icon: CreditCard },
  { to: '/items',       label: 'Items',        Icon: ShieldCheck },
  { to: '/maintenance', label: 'Maintenance',  Icon: Wrench },
  { to: '/settings',    label: 'Settings',     Icon: SettingsIcon },
];

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('turf_id'));
  const [turfName, setTurfName] = useState(localStorage.getItem('turf_name') || '');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const handleStorageChange = () => {
      setIsAuthenticated(!!localStorage.getItem('turf_id'));
      setTurfName(localStorage.getItem('turf_name') || '');
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('turf_id');
    localStorage.removeItem('turf_name');
    localStorage.removeItem('turf_user');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => {
      setIsAuthenticated(true);
      setTurfName(localStorage.getItem('turf_name'));
    }} />;
  }

  return (
    <BrowserRouter>
      <Toaster position="top-right" reverseOrder={false} />
      <div className="app-layout">
        <header className="navbar">
          <button className="mobile-menu-btn" onClick={() => setIsMenuOpen(true)} aria-label="Open Menu">
            <Menu size={24} />
          </button>

          <div className="navbar-brand desktop-only">
            <div className="brand-icon-wrap">
              <Goal size={24} color="#fff" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="brand-title">{turfName || 'TurfPro'}</h1>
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
            <div className="navbar-brand mobile-only">
              <div className="brand-icon-wrap" style={{ width: '32px', height: '32px' }}>
                <Goal size={18} color="#fff" strokeWidth={2.5} />
              </div>
            </div>
            <div className="avatar desktop-only" title={localStorage.getItem('turf_user')}>
              {turfName ? turfName.substring(0, 2).toUpperCase() : 'AD'}
            </div>
            <button className="btn-logout" onClick={handleLogout} title="Logout" aria-label="Logout">
              <LogOut size={16} aria-hidden="true" />
              <span className="desktop-only">Logout</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {isMenuOpen && <div className="mobile-drawer-backdrop" onClick={() => setIsMenuOpen(false)} />}
        <div className={`mobile-drawer ${isMenuOpen ? 'mobile-drawer--open' : ''}`}>
          <div className="modal-header">
            <h3>Menu</h3>
            <button className="modal-close" onClick={() => setIsMenuOpen(false)} aria-label="Close Menu">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <nav className="drawer-nav">
            {navItems.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setIsMenuOpen(false)}
                className={({ isActive }) => `drawer-item ${isActive ? 'drawer-item--active' : ''}`}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <main className="main-content">
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/customers"   element={<Customers />} />
            <Route path="/bookings"    element={<Bookings />} />
            <Route path="/payments"    element={<Payments />} />
            <Route path="/items"       element={<SportsItems />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/settings"    element={<Settings />} />
            <Route path="*"            element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
