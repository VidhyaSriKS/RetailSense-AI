import React, { useState, useEffect } from 'react';
import { Bell, Menu, X, User, Calendar, Clock } from 'lucide-react';
import { storeApi } from '../utils/api';

export default function Header({ toggleMobileMenu, isMobileMenuOpen }) {
  const [time, setTime] = useState(new Date());
  const [storeInfo, setStoreInfo] = useState({ name: 'Loading...' });
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Footfall Surge', text: 'Live visitors count exceeded 15. Standard capacity high.', time: '2 mins ago', unread: true },
    { id: 2, title: 'Tuesday Midweek Special Campaign', text: 'WhatsApp offer successfully delivered to 125 users.', time: '1 hour ago', unread: false },
    { id: 3, title: 'Peak Hours Impending', text: 'Daily peak hour pattern (6PM - 7PM) starting soon. Staff up.', time: '3 hours ago', unread: false },
  ]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    storeApi.get().then(setStoreInfo).catch(() => {});
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  const formatDate = (date) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-IN', options);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 border-b border-slate-900 flex items-center justify-between px-6 py-4 backdrop-blur-xl">
      {/* Mobile Menu Button & Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleMobileMenu}
          className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-900 transition-colors"
          aria-label="Toggle Navigation"
        >
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        
        <div>
          <h2 className="text-lg font-bold text-white leading-none">
            {storeInfo.name}
          </h2>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Chennai Store CCTV AI Active
          </p>
        </div>
      </div>

      {/* Date-Time & Profile Controls */}
      <div className="flex items-center gap-4 lg:gap-6">
        {/* Live Clock (Desktop only) */}
        <div className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-400 bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-blue-400" />
            <span>{formatDate(time)}</span>
          </div>
          <div className="w-px h-3 bg-slate-800"></div>
          <div className="flex items-center gap-1.5 font-mono text-slate-300">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{formatTime(time)}</span>
          </div>
        </div>

        {/* Notifications Icon & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-900 transition-all duration-200"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-slate-950 animate-ping"></span>
            )}
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-slate-950"></span>
            )}
          </button>

          {isNotificationsOpen && (
            <>
              {/* Overlay to close notifications */}
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setIsNotificationsOpen(false)}
              ></div>

              {/* Notification Box */}
              <div className="absolute right-0 mt-3 w-80 bg-slate-950 border border-slate-800/80 rounded-2xl shadow-2xl p-4 z-20 animate-in fade-in slide-in-from-top-3 duration-200">
                <div className="flex items-center justify-between border-b border-slate-900 pb-3 mb-3">
                  <h4 className="text-sm font-bold text-white">Alerts & Notifications</h4>
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead} 
                      className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-2.5 rounded-xl transition-colors ${
                        n.unread ? 'bg-blue-950/20 border border-blue-900/30' : 'bg-slate-900/20 border border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{n.title}</span>
                        <span className="text-[10px] text-slate-500 font-medium">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{n.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile Avatar */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center text-blue-400 select-none font-bold text-sm">
            R
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-bold text-white leading-tight">Ravi Kumar</div>
            <div className="text-[10px] text-slate-500 leading-none">Store Manager</div>
          </div>
        </div>
      </div>
    </header>
  );
}
