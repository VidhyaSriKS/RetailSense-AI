import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  Home, 
  Users, 
  Map, 
  Contact, 
  MessageSquare, 
  BarChart3, 
  Settings, 
  LogOut,
  Sparkles
} from 'lucide-react';
import { storeApi } from '../utils/api';

export default function Sidebar({ onLogout, closeMobileMenu }) {
  const navigate = useNavigate();
  const [storeInfo, setStoreInfo] = useState({ name: 'Loading...', plan: '...' });

  useEffect(() => {
    storeApi.get().then(setStoreInfo).catch(() => {});
  }, []);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Home },
    { name: 'Demographics', path: '/demographics', icon: Users },
    { name: 'Heatmap', path: '/heatmap', icon: Map },
    { name: 'Customers', path: '/customers', icon: Contact },
    { name: 'Offers & WhatsApp', path: '/offers', icon: MessageSquare },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleLogoutClick = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      onLogout();
      navigate('/login');
    }
  };

  return (
    <aside className="w-64 bg-slate-950/80 border-r border-slate-800/80 flex flex-col justify-between h-full py-6 px-4 backdrop-blur-xl">
      {/* Brand Logo & Name */}
      <div>
        <div className="flex items-center gap-3 px-2 mb-8 select-none">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white leading-none">
              RetailSense <span className="text-blue-500 font-extrabold">AI</span>
            </h1>
            <span className="text-xs text-slate-400 font-medium tracking-wider uppercase mt-1 block">
              See More. Sell More.
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMobileMenu}
                className={({ isActive }) => 
                  `flex items-center gap-3.5 px-4 py-3 rounded-xl font-medium transition-all duration-200 select-none group text-sm ${
                    isActive 
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-[18px] h-[18px] transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                    }`} />
                    <span>{item.name}</span>
                    {isActive && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/80"></span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-slate-800/80 pt-6 px-2 space-y-4">
        {/* Store Detail Card */}
        <div className="bg-slate-900/40 border border-slate-800/50 rounded-xl p-3">
          <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Store</div>
          <div className="text-sm font-semibold text-white truncate">{storeInfo.name}</div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase tracking-wide">
              {storeInfo.plan}
            </span>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogoutClick}
          className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-colors duration-200 text-sm font-medium"
        >
          <LogOut className="w-[18px] h-[18px]" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
