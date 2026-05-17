import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, CheckCircle2, AlertCircle, Loader2, IndianRupee, Users, ShoppingBag } from 'lucide-react';
import { getTurfSettings, updateTurfSettings } from '../services/api';
import { toast } from 'react-hot-toast';

export default function Settings() {
  const [settings, setSettings] = useState({
    name: '',
    hourly_rate: 1000,
    enable_per_person_fee: true,
    per_person_fee: 50,
    enable_item_charges: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await getTurfSettings();
      setSettings(res.data);
    } catch (err) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateTurfSettings(settings);
      // Sync state with server response to ensure consistency
      setSettings(res.data.data || res.data); 
      toast.success('Settings saved successfully!');
      
      localStorage.setItem('turf_name', settings.name);
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;

  return (
    <div className="page">
      <div className="page-header">
        <h2>Business Settings</h2>
        <p>Configure your turf rates and calculation preferences</p>
      </div>

      <div className="card" style={{ maxWidth: '800px' }}>
        <div className="card-header">
          <h3>Pricing & Rules</h3>
          <SettingsIcon size={20} color="var(--green-600)" />
        </div>
        <div className="card-body">

          <form onSubmit={handleSave}>
            <div className="form-group">
              <label htmlFor="turfName">Turf Name</label>
              <input 
                id="turfName"
                type="text" 
                value={settings.name} 
                onChange={e => setSettings({...settings, name: e.target.value})} 
                placeholder="e.g. Royal Arena"
              />
            </div>

            <div className="settings-section">
              <div className="settings-item">
                <div className="settings-info">
                  <div className="settings-title">
                    <IndianRupee size={18} aria-hidden="true" />
                    <label htmlFor="hourlyRate" style={{ cursor: 'pointer' }}>Hourly Rate</label>
                  </div>
                  <p className="settings-desc">Base charge per hour for turf usage.</p>
                </div>
                <div className="settings-control">
                  <div className="input-group">
                    <span aria-hidden="true">₹</span>
                    <input 
                      id="hourlyRate"
                      type="number" 
                      value={settings.hourly_rate} 
                      onChange={e => setSettings({...settings, hourly_rate: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="settings-item">
                <div className="settings-info">
                  <div className="settings-title">
                    <Users size={18} />
                    <span>Per Person Fee</span>
                  </div>
                  <p className="settings-desc">Additional charge based on number of players.</p>
                </div>
                <div className="settings-control">
                  <div className="toggle-wrap">
                    <label className="switch">
                      <input 
                        type="checkbox" 
                        checked={!!settings.enable_per_person_fee} 
                        onChange={e => setSettings({...settings, enable_per_person_fee: e.target.checked})}
                        aria-label="Enable Per Person Fee"
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                </div>
              </div>

              {settings.enable_per_person_fee && (
                <div className="settings-sub-item">
                  <div className="input-group">
                    <label htmlFor="perPersonFee">Fee Amount (₹)</label>
                    <input 
                      id="perPersonFee"
                      type="number" 
                      value={settings.per_person_fee} 
                      onChange={e => setSettings({...settings, per_person_fee: e.target.value})}
                    />
                  </div>
                </div>
              )}

              <div className="settings-item">
                <div className="settings-info">
                  <div className="settings-title">
                    <ShoppingBag size={18} />
                    <span>Item Charges</span>
                  </div>
                  <p className="settings-desc">Charge for sports items added to the booking.</p>
                </div>
                <div className="settings-control">
                  <div className="toggle-wrap">
                    <label className="switch">
                      <input 
                        type="checkbox" 
                        checked={!!settings.enable_item_charges} 
                        onChange={e => setSettings({...settings, enable_item_charges: e.target.checked})}
                        aria-label="Enable Item Charges"
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '32px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving} style={{ padding: '14px 40px' }}>
                {saving ? <Loader2 className="spin-icon" size={18} /> : <Save size={18} />}
                <span>{saving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
