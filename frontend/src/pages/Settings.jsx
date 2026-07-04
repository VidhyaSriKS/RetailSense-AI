import React, { useState, useEffect } from 'react';
import { 
  Store, 
  Video, 
  Bell, 
  Award, 
  CreditCard, 
  Plus, 
  Trash2, 
  Check, 
  Camera, 
  Sparkles 
} from 'lucide-react';
import { settingsApi } from '../utils/api';

const initialCameras = [
  { id: 1, name: "Main Entrance CCTV", location: "Entrance Gate", resolution: "1080p", fps: 30, status: "Active" },
  { id: 2, name: "Billing Desk Camera", location: "Cash Counter", resolution: "1080p", fps: 24, status: "Active" },
  { id: 3, name: "Electronics Display Cam", location: "Zone 3 Electronics", resolution: "720p", fps: 15, status: "Active" },
  { id: 4, name: "Apparel Showcase Cam", location: "Clothing Racks", resolution: "1080p", fps: 30, status: "Active" },
];

export default function Settings() {
  const [profile, setProfile] = useState({
    name: '',
    address: '',
    phone: '',
    manager: 'Ravi Kumar',
  });

  const [cameras, setCameras] = useState(initialCameras);
  const [newCamName, setNewCamName] = useState('');
  const [newCamLocation, setNewCamLocation] = useState('');

  const [notifications, setNotifications] = useState({
    peakAlerts: true,
    dailyEmail: true,
    weeklyWhatsApp: false,
  });

  const [loyalty, setLoyalty] = useState({
    pointsPerVisit: 50,
    redemptionThreshold: 500,
  });

  const [billingPlan, setBillingPlan] = useState('Growth Plan');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const data = await settingsApi.get();
        if (data) {
          setProfile({
            name: data.name || '',
            address: data.address || '',
            phone: data.phone || '',
            manager: 'Ravi Kumar',
          });
          setNotifications({
            peakAlerts: !!data.notifications?.peak_alerts,
            dailyEmail: !!data.notifications?.daily_email,
            weeklyWhatsApp: !!data.notifications?.weekly_whatsapp,
          });
          setBillingPlan(
            data.plan === 'growth' 
              ? 'Growth Plan' 
              : data.plan === 'pro' 
              ? 'Pro Plan' 
              : data.plan || 'Growth Plan'
          );
        }
      } catch (err) {
        console.error("Failed to load store settings from API:", err);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  // Save Settings
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await settingsApi.update({
        name: profile.name,
        address: profile.address,
        phone: profile.phone,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error(err);
      alert(`Failed to save settings: ${err.message}`);
    }
  };

  // Add Camera Feed
  const handleAddCamera = (e) => {
    e.preventDefault();
    if (!newCamName.trim() || !newCamLocation.trim()) return;

    const newCam = {
      id: cameras.length + 1,
      name: newCamName,
      location: newCamLocation,
      resolution: '1080p',
      fps: 30,
      status: 'Active',
    };

    setCameras([...cameras, newCam]);
    setNewCamName('');
    setNewCamLocation('');
    alert(`Camera "${newCamName}" added successfully.`);
  };

  // Remove Camera Feed
  const handleRemoveCamera = (id, name) => {
    if (window.confirm(`Are you sure you want to remove ${name}?`)) {
      setCameras(cameras.filter((cam) => cam.id !== id));
    }
  };

  // Toggle Notification setting
  const toggleNotification = async (key) => {
    const updatedNotifications = {
      ...notifications,
      [key]: !notifications[key],
    };
    
    setNotifications(updatedNotifications);
    
    try {
      await settingsApi.updateNotifications({
        peak_alerts: key === 'peakAlerts' ? !notifications.peakAlerts : notifications.peakAlerts,
        daily_email: key === 'dailyEmail' ? !notifications.dailyEmail : notifications.dailyEmail,
        weekly_whatsapp: key === 'weeklyWhatsApp' ? !notifications.weeklyWhatsApp : notifications.weeklyWhatsApp,
      });
    } catch (err) {
      console.error(err);
      setNotifications(notifications); // rollback
      alert(`Failed to save notification preferences: ${err.message}`);
    }
  };

  // Upgrade Plan simulation
  const handleUpgradePlan = () => {
    if (billingPlan === 'Pro Plan') {
      alert("You are already on the Pro Plan!");
      return;
    }
    if (window.confirm("Upgrade to Pro Plan for premium CCTV features & unlimited WhatsApp messages (₹2,499/month)?")) {
      setBillingPlan('Pro Plan');
      alert("Successfully upgraded to Pro Plan!");
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-slate-400 text-sm font-medium">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-6 select-none">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white">System Settings</h2>
        <p className="text-xs text-slate-400 mt-1">
          Configure camera network sources, profile metadata, loyalty parameters, and billing subscription.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        
        {/* Left Column (60%): Profile & Cameras */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* Profile Section */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Store className="w-4.5 h-4.5 text-blue-400" />
              Store Profile Metadata
            </h3>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Store Name</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 px-3.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Store Manager</label>
                  <input
                    type="text"
                    value={profile.manager}
                    onChange={(e) => setProfile({ ...profile, manager: e.target.value })}
                    className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 px-3.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Contact Phone</label>
                <input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 px-3.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Physical Address</label>
                <textarea
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  rows="2"
                  className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl p-3.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-medium resize-none leading-relaxed"
                ></textarea>
              </div>

              <div className="flex items-center justify-between pt-2">
                {saveSuccess ? (
                  <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 animate-pulse">
                    <Check className="w-4.5 h-4.5" />
                    Changes saved successfully!
                  </span>
                ) : (
                  <span></span>
                )}
                <button
                  type="submit"
                  className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl py-2.5 px-6 font-bold text-xs shadow-lg shadow-blue-600/10 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Save Profile Info
                </button>
              </div>
            </form>
          </div>

          {/* Camera Settings */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800 space-y-5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
              <Video className="w-4.5 h-4.5 text-blue-400" />
              CCTV Camera Feed Manager
            </h3>

            {/* Cameras List */}
            <div className="space-y-3">
              {cameras.map((cam) => (
                <div 
                  key={cam.id} 
                  className="flex items-center justify-between p-3.5 bg-slate-900/30 border border-slate-800/80 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/15 flex items-center justify-center">
                      <Camera className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">{cam.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">{cam.location} • {cam.resolution} @ {cam.fps}fps</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                      {cam.status}
                    </span>
                    <button 
                      onClick={() => handleRemoveCamera(cam.id, cam.name)}
                      className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-slate-900/80 transition-colors cursor-pointer"
                      title="Remove Camera Source"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Camera Form */}
            <form onSubmit={handleAddCamera} className="pt-4 border-t border-slate-800/80 space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Connect New Camera Source</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Source Name</label>
                  <input
                    type="text"
                    value={newCamName}
                    onChange={(e) => setNewCamName(e.target.value)}
                    placeholder="e.g. Back Alley Display Cam"
                    className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2 px-3 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Location Label</label>
                  <input
                    type="text"
                    value={newCamLocation}
                    onChange={(e) => setNewCamLocation(e.target.value)}
                    placeholder="e.g. Storage Exit Gate"
                    className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2 px-3 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl py-2 px-4.5 font-bold text-xs shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Camera Feed</span>
              </button>
            </form>
          </div>

        </div>

        {/* Right Column (40%): Notifications, Loyalty, Billing */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Notification settings */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bell className="w-4.5 h-4.5 text-blue-400" />
              Notification Channels
            </h3>
            
            <div className="space-y-3.5 pt-2">
              {/* Toggle 1: Peak Alerts */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Peak Hour Alert Messages</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Send a quick ping when visitors flow spike</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleNotification('peakAlerts')}
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none cursor-pointer ${
                    notifications.peakAlerts ? 'bg-blue-600' : 'bg-slate-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    notifications.peakAlerts ? 'translate-x-4' : 'translate-x-0'
                  }`}></div>
                </button>
              </div>

              {/* Toggle 2: Daily Report Email */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Daily Summary Emails</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Automated PDFs delivered to store mailbox</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleNotification('dailyEmail')}
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none cursor-pointer ${
                    notifications.dailyEmail ? 'bg-blue-600' : 'bg-slate-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    notifications.dailyEmail ? 'translate-x-4' : 'translate-x-0'
                  }`}></div>
                </button>
              </div>

              {/* Toggle 3: Weekly WhatsApp */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-white">Weekly WhatsApp Summary</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">Deliver AI recommendation list straight to phone</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleNotification('weeklyWhatsApp')}
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none cursor-pointer ${
                    notifications.weeklyWhatsApp ? 'bg-blue-600' : 'bg-slate-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    notifications.weeklyWhatsApp ? 'translate-x-4' : 'translate-x-0'
                  }`}></div>
                </button>
              </div>
            </div>
          </div>

          {/* Loyalty settings */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="w-4.5 h-4.5 text-blue-400" />
              Loyalty Engine Config
            </h3>

            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Points Awarded Per Visit</label>
                <input
                  type="number"
                  value={loyalty.pointsPerVisit}
                  onChange={(e) => setLoyalty({ ...loyalty, pointsPerVisit: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2 px-3 text-white text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Redemption Threshold (Pts)</label>
                <input
                  type="number"
                  value={loyalty.redemptionThreshold}
                  onChange={(e) => setLoyalty({ ...loyalty, redemptionThreshold: parseInt(e.target.value) || 0 })}
                  className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2 px-3 text-white text-xs font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Billing subscription card */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-blue-900/30 bg-gradient-to-br from-blue-950/20 to-slate-900/40 relative overflow-hidden flex flex-col justify-between h-52">
            <div className="absolute top-3 right-3 text-blue-500/10">
              <CreditCard className="w-24 h-24 stroke-[1px]" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider">CCTV Subscription Plan</span>
              <div className="flex items-center gap-2.5 mt-2">
                <h3 className="text-xl font-black text-white">{billingPlan}</h3>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase tracking-wide">
                  Active
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">Includes 4 high-definition camera feeds and up to 5,000 monthly broadcast messages.</p>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[10px] text-slate-500 font-semibold">Renews on July 10, 2026</span>
              <button
                onClick={handleUpgradePlan}
                className="flex items-center gap-1 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-md active:scale-[0.98] transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Upgrade to Pro</span>
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
