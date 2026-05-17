import { useState } from 'react';
import { Goal, Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import { login } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await login({ username, password });
      const { turf } = res.data;
      
      localStorage.setItem('turf_id', turf.id);
      localStorage.setItem('turf_name', turf.name);
      localStorage.setItem('turf_user', turf.username);
      
      toast.success(`Welcome back, ${turf.name}!`);
      onLoginSuccess();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    try {
      const res = await login({ username: 'admin', password: 'admin123' });
      const { turf } = res.data;
      
      localStorage.setItem('turf_id', turf.id);
      localStorage.setItem('turf_name', turf.name);
      localStorage.setItem('turf_user', turf.username);
      
      toast.success(`Welcome back (Demo Account)!`);
      onLoginSuccess();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Goal size={32} color="#fff" strokeWidth={2.5} />
          </div>
          <h1>TurfPro</h1>
          <p>Sign in to manage your turf</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? <Loader2 className="spinner-mini" /> : 'Sign In'}
          </button>
          
          <button 
            type="button" 
            className="btn btn-outline btn-block" 
            style={{ marginTop: '10px' }}
            onClick={handleDemoLogin} 
            disabled={loading}
          >
            {loading ? <Loader2 className="spinner-mini" /> : 'Try Demo'}
          </button>
        </form>

        <div className="login-footer">
          <p>© 2026 TurfPro Management Systems</p>
        </div>
      </div>
    </div>
  );
}
