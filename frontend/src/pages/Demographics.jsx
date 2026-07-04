import React, { useState, useEffect } from 'react';
import { Users, Info, TrendingUp, Sparkles } from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';
import { demographicsApi } from '../utils/api';

export default function Demographics() {
  const [todayDemo, setTodayDemo] = useState(null);
  const [hourlyDemo, setHourlyDemo] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDemographics() {
      try {
        const [todayRes, hourlyRes] = await Promise.allSettled([
          demographicsApi.getToday(),
          demographicsApi.getHourly()
        ]);
        
        if (todayRes.status === 'fulfilled' && todayRes.value) {
          setTodayDemo(todayRes.value);
        }
        if (hourlyRes.status === 'fulfilled' && hourlyRes.value) {
          setHourlyDemo(hourlyRes.value);
        }
      } catch (err) {
        console.error('Failed to fetch demographics', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDemographics();
  }, []);

  // Map backend data to recharts format
  const ageDistribution = todayDemo ? [
    { name: '18-25', value: todayDemo.age_groups['18-25'] || 0, color: '#3B82F6' },
    { name: '26-35', value: todayDemo.age_groups['26-35'] || 0, color: '#10B981' },
    { name: '36-50', value: todayDemo.age_groups['36-50'] || 0, color: '#F59E0B' },
    { name: '50+', value: todayDemo.age_groups['50+'] || 0, color: '#EF4444' },
  ] : [];

  const totalAge = ageDistribution.reduce((sum, item) => sum + item.value, 0);
  const ageDistributionPct = ageDistribution.map(item => ({
    ...item,
    value: totalAge > 0 ? Math.round((item.value / totalAge) * 100) : 0
  }));

  const maxAgeGroup = ageDistributionPct.length > 0 ? ageDistributionPct.reduce((prev, current) => (prev.value > current.value) ? prev : current) : { name: '--', value: 0 };

  const genderSplit = {
    male: todayDemo ? todayDemo.male_percent : 50,
    female: todayDemo ? todayDemo.female_percent : 50
  };

  const formatHour = (h) => {
    if (h === 0) return '12 AM';
    if (h < 12) return `${h} AM`;
    if (h === 12) return '12 PM';
    return `${h - 12} PM`;
  };

  const demographicsTimeline = hourlyDemo.map(item => ({
    hour: formatHour(item.hour),
    '18-25': item.age_18_25,
    '26-35': item.age_26_35,
    '36-50': item.age_36_50,
    '50+': item.age_50_plus
  }));
  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Demographics Analytics</h2>
        <p className="text-xs text-slate-400 mt-1">
          Detailed insights into age and gender distribution extracted from CCTV camera scans.
        </p>
      </div>

      {/* Top Insight Highlight Card */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800 bg-gradient-to-r from-blue-950/20 via-[#161c2d]/40 to-slate-900/40 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4 select-none">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-blue-500/30 to-transparent"></div>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15">
            <Sparkles className="w-5.5 h-5.5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Top Demographic Insight</h4>
            <p className="text-sm font-semibold text-slate-200 mt-1">
              "Young adults 18-25 peak at 7PM — target them with evening offers"
            </p>
          </div>
        </div>
        <button className="text-xs font-bold text-blue-400 hover:text-blue-300 border border-blue-500/20 hover:border-blue-500/40 px-4 py-2 rounded-xl transition-all cursor-pointer">
          Create Evening Campaign
        </button>
      </div>

      {/* Grid: Age & Gender */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
        
        {/* Left Card (60%): Age Distribution Donut */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-5 md:p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Age Group Distribution</h3>
            <p className="text-xs text-slate-400 mt-1">Proportion of store visitors across main age bands.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-6 py-6">
            {/* Pie Chart container */}
            <div className="h-48 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Pie
                    data={ageDistributionPct}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {ageDistributionPct.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              
              {/* Central text label inside donut */}
              <div className="absolute text-center select-none pointer-events-none">
                <span className="text-2xl font-black text-white">{loading ? '--' : `${maxAgeGroup.value}%`}</span>
                <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold">{loading ? 'Loading' : `${maxAgeGroup.name} Group`}</span>
              </div>
            </div>

            {/* Custom Legend details */}
            <div className="space-y-3">
              {ageDistributionPct.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-2 rounded-xl bg-slate-900/30 border border-slate-800/40">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-md block" style={{ backgroundColor: item.color }}></span>
                    <span className="text-xs font-semibold text-slate-300">{item.name}</span>
                  </div>
                  <span className="text-xs font-bold text-white">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Card (40%): Gender Split */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-5 md:p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Gender Segment Split</h3>
            <p className="text-xs text-slate-400 mt-1">Estimated customer gender profile matching ratio.</p>
          </div>

          <div className="py-8 space-y-8">
            {/* Visual Progress bar */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-blue-400 flex items-center gap-1.5">Male ({genderSplit.male}%)</span>
                <span className="text-emerald-400 flex items-center gap-1.5">Female ({genderSplit.female}%)</span>
              </div>

              {/* Progress bar split */}
              <div className="w-full h-4 rounded-full bg-slate-900 flex overflow-hidden border border-slate-800">
                <div className="h-full bg-blue-500 transition-all" style={{ width: `${genderSplit.male}%` }}></div>
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${genderSplit.female}%` }}></div>
              </div>
            </div>

            {/* Comparative indicators */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-blue-950/10 border border-blue-900/20 text-center">
                <span className="text-2xl font-black text-blue-400">{genderSplit.male}%</span>
                <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold mt-1">Male Customers</span>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-950/10 border border-emerald-900/20 text-center">
                <span className="text-2xl font-black text-emerald-400">{genderSplit.female}%</span>
                <span className="block text-[9px] text-slate-400 uppercase tracking-wider font-bold mt-1">Female Customers</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/30 border border-slate-800/40 text-center">
            <span className="text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-400" />
              Calculated using face structure scans
            </span>
          </div>
        </div>

      </div>

      {/* Time-Based Demographic Flow Chart */}
      <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-white">Time-based Demographic Flow</h3>
          <p className="text-xs text-slate-400 mt-1">Which age groups visit the store at what hours throughout the day?</p>
        </div>

        <div className="h-[300px] w-full mt-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={demographicsTimeline} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="color1825" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="color2635" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="color3650" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="color50" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
              <XAxis dataKey="hour" stroke="#9ca3af" fontSize={11} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                itemStyle={{ color: '#fff' }}
              />
              <Area type="monotone" dataKey="18-25" stackId="1" stroke="#3B82F6" fillOpacity={1} fill="url(#color1825)" name="18-25 (Gen Z)" />
              <Area type="monotone" dataKey="26-35" stackId="1" stroke="#10B981" fillOpacity={1} fill="url(#color2635)" name="26-35 (Millennials)" />
              <Area type="monotone" dataKey="36-50" stackId="1" stroke="#F59E0B" fillOpacity={1} fill="url(#color3650)" name="36-50 (Gen X)" />
              <Area type="monotone" dataKey="50+" stackId="1" stroke="#EF4444" fillOpacity={1} fill="url(#color50)" name="50+ (Seniors)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
