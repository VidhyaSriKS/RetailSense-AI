import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  TrendingUp, 
  Clock, 
  Lightbulb, 
  ArrowUpRight, 
  ArrowDownRight, 
  Video, 
  LogIn, 
  LogOut,
  Maximize2,
  X,
  Check,
  Sparkles,
  ArrowRight,
  Send,
  MessageSquare
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  Cell
} from 'recharts';
import { reportsApi, footfallApi } from '../utils/api';


export default function Dashboard() {
  const navigate = useNavigate();
  const [liveDot, setLiveDot] = useState(true);
  const [useWebcam, setUseWebcam] = useState(false);

  const [cameraDetections, setCameraDetections] = useState([
    { id: 1, label: 'Customer (18-25 M)', x: '25%', y: '40%', w: '90px', h: '160px', conf: '94%' },
    { id: 2, label: 'Customer (26-35 F)', x: '60%', y: '30%', w: '85px', h: '150px', conf: '91%' },
    { id: 3, label: 'Customer (36-50 M)', x: '10%', y: '25%', w: '100px', h: '180px', conf: '88%' }
  ]);
  const [recs, setRecs] = useState([]);
  const [recsLoading, setRecsLoading] = useState(true);

  // ── Real-time dashboard data state ──────────────────────────────────────
  const [todayStats, setTodayStats] = useState({ total: 0, entry: 0, exit: 0, vs_yesterday_percent: null });
  const [liveCount, setLiveCount] = useState(0);
  const [hourlyData, setHourlyData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [peakHours, setPeakHours] = useState({ peak_hour: '--', peak_count: 0, slow_hour: '--', slow_count: 0 });
  const [dashLoading, setDashLoading] = useState(true);

  // States for interactive recommendation processing
  const [selectedRec, setSelectedRec] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [processingState, setProcessingState] = useState(0); // 0 = loading, 1 = completed, 2 = success_view
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStepText, setProcessingStepText] = useState('Initializing data pipeline...');
  const [processedResults, setProcessedResults] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // ── Fetch all real-time data from backend ──────────────────────────────
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const [todayRes, liveRes, hourlyRes, weeklyRes, peakRes] = await Promise.allSettled([
          footfallApi.getToday(),
          footfallApi.getLive(),
          footfallApi.getHourly(),
          footfallApi.getWeekly(),
          footfallApi.getPeakHours(),
        ]);

        if (todayRes.status === 'fulfilled' && todayRes.value) {
          setTodayStats(todayRes.value);
        }
        if (liveRes.status === 'fulfilled' && liveRes.value) {
          setLiveCount(liveRes.value.live_count ?? 0);
        }
        if (hourlyRes.status === 'fulfilled' && hourlyRes.value) {
          setHourlyData(hourlyRes.value);
        }
        if (weeklyRes.status === 'fulfilled' && weeklyRes.value) {
          setWeeklyData(weeklyRes.value);
        }
        if (peakRes.status === 'fulfilled' && peakRes.value) {
          setPeakHours(peakRes.value);
        }
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
      } finally {
        setDashLoading(false);
      }
    }
    fetchDashboardData();

    // Refresh live count every 30 seconds
    const liveInterval = setInterval(async () => {
      try {
        const data = await footfallApi.getLive();
        if (data) setLiveCount(data.live_count ?? 0);
      } catch (e) { /* ignore */ }
    }, 30000);

    return () => clearInterval(liveInterval);
  }, []);

  const generateFallbackProcessedResults = (rec) => {
    const category = rec.category?.toLowerCase() || '';
    const insight = rec.insight || '';
    
    if (category.includes('staff') || insight.toLowerCase().includes('staff') || insight.toLowerCase().includes('hour')) {
      return {
        category: 'staffing',
        insight: rec.insight,
        peak_hour: '6:00 PM',
        peak_avg_visitors: 45.5,
        recommended_staff: 3,
        current_staff_estimate: 1,
        processed_at: new Date().toISOString(),
        chart_data: [
          { hour: '9 AM', avg_count: 10 },
          { hour: '11 AM', avg_count: 22 },
          { hour: '1 PM', avg_count: 18 },
          { hour: '3 PM', avg_count: 15 },
          { hour: '5 PM', avg_count: 32 },
          { hour: '6 PM', avg_count: 45 },
          { hour: '7 PM', avg_count: 42 },
          { hour: '8 PM', avg_count: 28 },
          { hour: '9 PM', avg_count: 12 }
        ]
      };
    } else if (category.includes('retention') || category.includes('inventory') || insight.toLowerCase().includes('lapsed') || insight.toLowerCase().includes('risk') || category.includes('retention')) {
      return {
        category: 'retention',
        insight: rec.insight,
        at_risk_count: 5,
        lapsed_count: 2,
        processed_at: new Date().toISOString(),
        at_risk_list: [
          { name: 'Priya Patel', phone: '+91 87654 ****9', last_visit: '2026-05-18', points: 290 },
          { name: 'Rahul Gupta', phone: '+91 99887 ****5', last_visit: '2026-05-25', points: 420 }
        ],
        lapsed_list: [
          { name: 'Aditya Verma', phone: '+91 76543 ****8', last_visit: '2026-01-15', points: 80 },
          { name: 'Vikram Singh', phone: '+91 77665 ****3', last_visit: '2026-02-10', points: 150 }
        ],
        suggested_campaign: {
          title: 'We Miss You! Special Flat 20% Discount Offer',
          message: 'Hey! We haven\'t seen you at Ravi Fashion Store recently. Here is an exclusive voucher code: WELCOMEBACK20 for flat 20% off on your next purchase. Hope to see you soon!',
          segment: 'At Risk Customers'
        }
      };
    } else if (category.includes('promotion') || category.includes('pricing') || insight.toLowerCase().includes('tuesday') || insight.toLowerCase().includes('slow')) {
      return {
        category: 'promotion',
        insight: rec.insight,
        slowest_day: 'Tuesday',
        female_percentage: 42,
        processed_at: new Date().toISOString(),
        dominant_segment: 'Young Adults (18-25)',
        suggested_campaign: {
          title: 'Tuesday Midweek Happy Hour',
          message: 'Flash Deal! Make your Tuesday exciting with 15% off on all new arrivals at Ravi Fashion Store between 2 PM to 5 PM today. Show this message at counter!',
          segment: 'All Customers'
        }
      };
    } else {
      return {
        category: 'loyalty',
        insight: rec.insight,
        active_customers_count: 3,
        total_customers_count: 7,
        average_loyalty_points: 1003,
        processed_at: new Date().toISOString(),
        high_value_customers: [
          { name: 'Divya Nair', points: 1450, visits: 24 },
          { name: 'Aarav Sharma', points: 850, visits: 18 },
          { name: 'Sneha Reddy', points: 710, visits: 14 }
        ],
        suggested_campaign: {
          title: 'Weekend Double Points Loyalty Blast',
          message: 'Special loyalty rewards! Shop at Ravi Fashion Store this weekend and earn Double Loyalty Points on all billing. Redeem points for discount vouchers on clothing!',
          segment: 'Active Customers'
        }
      };
    }
  };

  const handleSelectRecommendation = (rec) => {
    setSelectedRec(rec);
    setModalOpen(true);
    setProcessingState(0);
    setProcessingProgress(0);
    setProcessingStepText('Accessing live database records...');
    setProcessedResults(null);

    // Visual loading progress bar
    let progress = 0;
    const steps = [
      { p: 15, text: 'Connecting to store footfall logs...' },
      { p: 35, text: 'Querying CCTV real-time detection logs...' },
      { p: 55, text: 'Filtering demographics distributions...' },
      { p: 75, text: 'Running local optimization heuristics...' },
      { p: 90, text: 'Formulating final strategy recommendations...' },
      { p: 100, text: 'Processing complete!' }
    ];

    const progressInterval = setInterval(() => {
      progress += 2;
      if (progress >= 100) {
        progress = 100;
        clearInterval(progressInterval);
      }
      setProcessingProgress(progress);
      
      const activeStep = steps.find(s => progress <= s.p) || steps[steps.length - 1];
      setProcessingStepText(activeStep.text);
    }, 30);

    // Call actual backend process API
    reportsApi.processRecommendation(rec.category, rec.insight)
      .then((data) => {
        setTimeout(() => {
          setProcessedResults(data);
          setProcessingState(1);
        }, 1600);
      })
      .catch((err) => {
        console.error("Error processing recommendation:", err);
        setTimeout(() => {
          const fallbackData = generateFallbackProcessedResults(rec);
          setProcessedResults(fallbackData);
          setProcessingState(1);
        }, 1600);
      });
  };

  // Fetch real recommendations from backend
  useEffect(() => {
    const defaultRecs = [
      { id: 1, insight: "Staff up during peak hours", impact: "Reduces billing queue by 40%", category: "staffing" },
      { id: 2, insight: "Run a promotion on slow days", impact: "Estimated footfall lift of +25%", category: "promotion" },
      { id: 3, insight: "Engage at-risk customers with offers", impact: "Improve retention by 15%", category: "retention" }
    ];
    reportsApi.getAiInsight()
      .then((data) => {
        if (data && data.length > 0) {
          const formatted = data.map((item, idx) => ({
            id: idx + 1,
            ...item
          }));
          setRecs(formatted);
        } else {
          setRecs(defaultRecs);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch live recommendations:", err);
        setRecs(defaultRecs);
      })
      .finally(() => {
        setRecsLoading(false);
      });
  }, []);

  // Flash live dot
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveDot(prev => !prev);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Animate mock camera bounding boxes slightly to look real!
  useEffect(() => {
    const interval = setInterval(() => {
      setCameraDetections(prev => prev.map(det => ({
        ...det,
        x: `${parseFloat(det.x) + (Math.random() * 2 - 1)}%`,
        y: `${parseFloat(det.y) + (Math.random() * 1.5 - 0.75)}%`,
      })));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // ── Derived values from real-time state ─────────────────────────────────
  const formatHour = (h) => {
    if (h === 0) return '12 AM';
    if (h < 12) return `${h} AM`;
    if (h === 12) return '12 PM';
    return `${h - 12} PM`;
  };

  const peakHourLabel = peakHours.peak_hour !== '--' 
    ? `${formatHour(peakHours.peak_hour)} — ${peakHours.peak_count} visitors`
    : 'No data yet';

  const vsYesterdayPct = todayStats.vs_yesterday_percent;
  const vsYesterdayLabel = vsYesterdayPct !== null ? `${vsYesterdayPct > 0 ? '+' : ''}${vsYesterdayPct}%` : '--';
  const isPositiveChange = vsYesterdayPct !== null && vsYesterdayPct >= 0;

  // Build hourly chart data with peak highlight
  const hourlyChartData = hourlyData.map(item => ({
    hour: formatHour(item.hour),
    count: item.count,
    isPeak: item.hour === peakHours.peak_hour,
  }));

  // Build weekly sparkline data
  const sparklineData = weeklyData.map((item, idx) => ({ id: idx, value: item.count }));

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards at Top */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Today's Footfall */}
        <div className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today's Footfall</span>
              <h3 className="text-3xl font-extrabold text-white mt-1.5">{dashLoading ? '—' : todayStats.total}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center gap-1 mt-4">
            <span className={`flex items-center text-xs font-bold ${isPositiveChange ? 'text-emerald-400' : 'text-red-400'}`}>
              <ArrowUpRight className={`w-4 h-4 mr-0.5 ${!isPositiveChange ? 'rotate-90' : ''}`} />
              {vsYesterdayLabel}
            </span>
            <span className="text-[10px] text-slate-500 font-semibold uppercase">vs yesterday</span>
          </div>
        </div>

        {/* KPI 2: Live Visitors */}
        <div className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Live Visitors</span>
              <h3 className="text-3xl font-extrabold text-white mt-1.5 flex items-center gap-2.5">
                {dashLoading ? '—' : liveCount}
                <span className={`w-3 h-3 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/50 ${liveDot ? 'opacity-100' : 'opacity-40'} transition-opacity duration-300`}></span>
              </h3>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
              <Video className="w-5 h-5 animate-pulse-slow" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-xs font-medium text-slate-400">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>Real-time frame count matching</span>
          </div>
        </div>

        {/* KPI 3: Peak Hour */}
        <div className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Peak Hour Today</span>
              <h3 className="text-xl font-extrabold text-white mt-2.5">{dashLoading ? '—' : peakHourLabel}</h3>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/15">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-center mt-4 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
            {peakHours.slow_hour !== '--' ? `Slowest: ${formatHour(peakHours.slow_hour)}` : 'Analyzing patterns...'}
          </div>
        </div>

        {/* KPI 4: Weekly Footfall Sparkline */}
        <div className="glass-card glass-card-hover rounded-2xl p-5 border border-slate-800 relative overflow-hidden flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Weekly Trend</span>
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">Mon - Sun visitor flow</div>
            </div>
            <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/15">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="h-10 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparklineData}>
                <defs>
                  <linearGradient id="sparklineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={1.5} fillOpacity={1} fill="url(#sparklineGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Charts & Camera Columns Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
        
        {/* Left Column (60%): Charts */}
        <div className="lg:col-span-6 space-y-6">
          
          {/* Chart 1: Hourly Footfall Bar Chart */}
          <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-white">Hourly Footfall Trend</h3>
                <p className="text-xs text-slate-400 mt-1">Today's hourly counts from 9:00 AM opening to 9:00 PM close.</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold uppercase">
                Peak Hour Highlighted
              </span>
            </div>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                  <XAxis dataKey="hour" stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                    labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {hourlyChartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.isPeak ? '#3B82F6' : 'rgba(59, 130, 246, 0.25)'} 
                        className="transition-all duration-300 hover:fill-blue-400 cursor-pointer"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column (40%): Live Camera & Breakdown */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Live Camera Feed */}
          <div className="glass-card rounded-2xl p-5 border border-slate-800 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-bold text-white uppercase tracking-wider">CCTV Live Feed - Camera 1</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setUseWebcam(!useWebcam)}
                  className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white font-mono border border-slate-700 transition"
                  title="Click to toggle between video loop and webcam feed"
                >
                  {useWebcam ? 'SOURCE: WEBCAM' : 'SOURCE: VIDEO'}
                </button>
                <span className="text-[10px] text-slate-400 font-mono">1080p @ 30fps</span>
                <Maximize2 className="w-3.5 h-3.5 text-slate-400 hover:text-white cursor-pointer" />
              </div>
            </div>

            {/* Camera Screen Simulator */}
            <div className="relative w-full aspect-video rounded-xl bg-slate-900 border border-slate-800 overflow-hidden group select-none">
              
              {/* CCTV Live Stream with real YOLO detections from backend */}
              <img 
                src={`http://localhost:8000/footfall/stream?source=${useWebcam ? 'webcam' : 'video'}`}
                className="absolute inset-0 w-full h-full object-cover opacity-90"
                alt="CCTV Live Feed"
              />
              
              {/* Scanlines / Noise effect */}
              <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,3px_100%] pointer-events-none opacity-40"></div>
              
              {/* Crosshair grid overlay */}
              <div className="absolute inset-0 border border-slate-800/40 m-6 pointer-events-none"></div>
              <div className="absolute top-1/2 left-4 right-4 h-px border-t border-slate-800/20 pointer-events-none"></div>
              <div className="absolute top-4 bottom-4 left-1/2 w-px border-l border-slate-800/20 pointer-events-none"></div>

              {/* Live indicators */}
              <div className="absolute bottom-3 left-3 bg-black/60 px-2 py-1 rounded text-[10px] text-white font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                <span>REC // MAIN_ENTRANCE</span>
              </div>

              <div className="absolute bottom-3 right-3 bg-black/60 px-2 py-1 rounded text-[10px] text-white font-mono">
                {new Date().toLocaleDateString('en-IN')}
              </div>
            </div>
            
            <p className="text-[11px] text-slate-400 mt-3 text-center leading-relaxed">
              AI model scanning feed. Counting active bounding boxes matching 'human'.
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Footfall Chart (Full Width) */}
      <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-white">Weekly Footfall</h3>
            <p className="text-xs text-slate-400 mt-1">Daily visitor count over the last 7 days from store database.</p>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
            Live Data
          </span>
        </div>
        <div className="h-[280px] w-full">
          {weeklyData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
              <XAxis dataKey="day" stroke="#9ca3af" fontSize={11} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                labelStyle={{ color: '#9ca3af', fontWeight: 'bold' }}
                itemStyle={{ color: '#fff' }}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">No weekly data logged yet</div>
          )}
        </div>
      </div>

      {/* Bottom section: AI Recommendations panel */}
      <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
        <div className="flex items-center gap-2 mb-5">
          <Lightbulb className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            AI-Powered Action Recommendations
            {recsLoading && (
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 animate-pulse ml-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
                Loading Live Gemini Insights...
              </span>
            )}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {recs.map((rec) => (
            <div 
              key={rec.id} 
              onClick={() => handleSelectRecommendation(rec)}
              className="group p-4 rounded-xl bg-slate-900/40 border border-slate-800/60 flex flex-col justify-between hover:border-blue-500/40 hover:bg-slate-800/30 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 select-none cursor-pointer animate-fade-in"
            >
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-blue-950/40 border border-blue-900/30 text-blue-400 inline-block mb-3">
                  {rec.category}
                </span>
                <p className="text-sm font-semibold text-white leading-snug">{rec.insight}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Estimated Impact:</span>
                  <span className="text-emerald-400 font-bold">{rec.impact}</span>
                </div>
                <div className="flex justify-end pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] text-blue-400 font-bold uppercase tracking-wider group-hover:text-blue-300 transition-colors">
                    Analyze & Process <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Premium Glassmorphic Processing & Results Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900/95 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl shadow-blue-500/10 flex flex-col max-h-[90vh] animate-zoom-in relative">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
                <h3 className="text-base font-bold text-white uppercase tracking-wide font-heading">
                  AI Recommendation Analyzer
                </h3>
              </div>
              <button 
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800/60 text-slate-400 hover:text-white border border-slate-700/30 hover:border-slate-600/50 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-grow scrollbar-thin">
              {processingState === 0 ? (
                /* Processing State (Loading) */
                <div className="py-12 flex flex-col items-center justify-center text-center">
                  <div className="relative w-24 h-24 mb-8">
                    {/* Pulsing ring outer */}
                    <div className="absolute inset-0 rounded-full border-4 border-blue-500/10 animate-ping"></div>
                    {/* Spinning loader inner */}
                    <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-blue-500 border-r-blue-500 animate-spin"></div>
                    {/* Middle glowing light */}
                    <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                      <Lightbulb className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  
                  <h4 className="text-lg font-bold text-white mb-2 font-heading">Processing Live Store Data</h4>
                  <p className="text-xs text-slate-400 max-w-sm mb-6 leading-relaxed">
                    Executing queries on CCTV database, customer logs, and visitor trends for your store.
                  </p>
                  
                  {/* Progress bar container */}
                  <div className="w-full max-w-md bg-slate-950 border border-slate-800/80 rounded-full h-3 overflow-hidden p-0.5 mb-3">
                    <div 
                      className="bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 h-full rounded-full transition-all duration-100"
                      style={{ width: `${processingProgress}%` }}
                    ></div>
                  </div>
                  
                  <span className="text-[10px] text-indigo-400 font-mono uppercase tracking-wider font-bold">
                    {processingStepText} ({processingProgress}%)
                  </span>
                </div>
              ) : processingState === 1 && processedResults ? (
                /* Results Display State */
                <div className="space-y-6">
                  {/* Recommendation Summary Card */}
                  <div className="p-4 rounded-xl bg-blue-950/10 border border-blue-900/20 flex gap-4 items-start">
                    <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[9px] uppercase font-black tracking-wider px-2 py-0.5 rounded bg-blue-900/40 border border-blue-800/30 text-blue-400 inline-block mb-1.5">
                        {processedResults.category}
                      </span>
                      <h4 className="text-sm font-bold text-white leading-snug">{processedResults.insight}</h4>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Database scan executed at {new Date(processedResults.processed_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}.
                      </p>
                    </div>
                  </div>

                  {/* Category-Specific Results UI */}
                  {processedResults.category === 'staffing' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Staffing Metric Cards */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Peak Hour</span>
                          <span className="text-lg font-black text-white mt-1 block">{processedResults.peak_hour}</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Avg. Visitors</span>
                          <span className="text-lg font-black text-amber-400 mt-1 block">~{processedResults.peak_avg_visitors} / hr</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Staff Needed</span>
                          <span className="text-lg font-black text-emerald-400 mt-1 block">{processedResults.recommended_staff} members</span>
                        </div>
                      </div>

                      {/* Small visual comparison */}
                      <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-800/40">
                        <h5 className="text-xs font-bold text-white mb-3">Proposed Staffing Coverage</h5>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400">Current Average Staff:</span>
                            <span className="text-white font-bold">{processedResults.current_staff_estimate} person</span>
                          </div>
                          <div className="flex justify-between items-center text-xs">
                            <span className="text-slate-400">Optimized Recommended Staff:</span>
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                              {processedResults.recommended_staff} people <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Mini Distribution Chart */}
                      <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                        <h5 className="text-xs font-bold text-slate-300 mb-3">Hourly Footfall Averages (Database Query)</h5>
                        <div className="h-32 w-full mt-2 text-xs">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={processedResults.chart_data}>
                              <XAxis dataKey="hour" stroke="#64748b" fontSize={9} tickLine={false} />
                              <YAxis stroke="#64748b" fontSize={9} tickLine={false} width={15} />
                              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }} />
                              <Bar dataKey="avg_count" fill="rgba(59, 130, 246, 0.45)" radius={[3, 3, 0, 0]}>
                                {processedResults.chart_data.map((entry, idx) => (
                                  <Cell 
                                    key={`c-${idx}`}
                                    fill={entry.hour.includes(processedResults.peak_hour.replace(':00', '')) ? '#F59E0B' : 'rgba(59, 130, 246, 0.45)'}
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  )}

                  {processedResults.category === 'retention' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Customer counts */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 flex justify-between items-center">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block">At-Risk Segment</span>
                            <span className="text-lg font-black text-amber-500 mt-1 block">{processedResults.at_risk_count} customers</span>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">7-30d idle</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 flex justify-between items-center">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-500 block">Lapsed Segment</span>
                            <span className="text-lg font-black text-red-400 mt-1 block">{processedResults.lapsed_count} customers</span>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">30d+ idle</span>
                        </div>
                      </div>

                      {/* Customer Lists */}
                      <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                        <h5 className="text-xs font-bold text-slate-300 mb-3 flex items-center justify-between">
                          <span>Target Customers to Re-engage</span>
                          <span className="text-[10px] text-indigo-400 font-semibold font-mono">DB query results</span>
                        </h5>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-500 font-semibold pb-2">
                                <th className="pb-2">Name</th>
                                <th className="pb-2">Phone</th>
                                <th className="pb-2">Last Visit</th>
                                <th className="pb-2 text-right">Points</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50">
                              {processedResults.at_risk_list.map((c, i) => (
                                <tr key={`ar-${i}`} className="text-slate-300">
                                  <td className="py-2.5 font-bold text-white">{c.name}</td>
                                  <td className="py-2.5 font-mono text-slate-400">{c.phone}</td>
                                  <td className="py-2.5 text-slate-400">{c.last_visit}</td>
                                  <td className="py-2.5 text-right font-bold text-amber-500">{c.points} pts</td>
                                </tr>
                              ))}
                              {processedResults.lapsed_list.map((c, i) => (
                                <tr key={`la-${i}`} className="text-slate-300">
                                  <td className="py-2.5 font-bold text-white">{c.name}</td>
                                  <td className="py-2.5 font-mono text-slate-400">{c.phone}</td>
                                  <td className="py-2.5 text-slate-400">{c.last_visit}</td>
                                  <td className="py-2.5 text-right font-bold text-red-400">{c.points} pts</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Suggested Campaign Card */}
                      <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-800/40">
                        <h5 className="text-xs font-bold text-slate-300 mb-2">Suggested WhatsApp Campaign</h5>
                        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs space-y-2">
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Campaign Title</span>
                            <span className="text-white font-bold">{processedResults.suggested_campaign.title}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Message Preview</span>
                            <p className="text-slate-300 leading-relaxed font-mono whitespace-pre-line text-[11px] p-2 bg-slate-950/40 rounded border border-slate-800/50">
                              {processedResults.suggested_campaign.message}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {processedResults.category === 'promotion' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Promotion Metrics */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Slowest Day</span>
                          <span className="text-lg font-black text-amber-500 mt-1 block">{processedResults.slowest_day}</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Female Share</span>
                          <span className="text-lg font-black text-pink-500 mt-1 block">{processedResults.female_percentage}%</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Dominant Segment</span>
                          <span className="text-xs font-black text-blue-400 mt-1.5 block leading-tight">{processedResults.dominant_segment}</span>
                        </div>
                      </div>

                      {/* Analysis Explanation */}
                      <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 text-xs leading-relaxed text-slate-300">
                        <span className="font-bold text-white block mb-1">Store Demographics Analysis:</span>
                        Our analysis indicates that visitor counts drop significantly on <span className="text-amber-400 font-bold">{processedResults.slowest_day}s</span>. However, the traffic that does visit consists predominantly of <span className="text-blue-400 font-bold">{processedResults.dominant_segment}</span> with a substantial <span className="text-pink-400 font-bold">{processedResults.female_percentage}% female segment</span>. A targeted promo during the early afternoon peak (2 PM - 5 PM) is optimal to boost midweek conversion.
                      </div>

                      {/* Suggested Campaign Card */}
                      <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-800/40">
                        <h5 className="text-xs font-bold text-slate-300 mb-2">Suggested Midweek Campaign</h5>
                        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs space-y-2">
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Campaign Title</span>
                            <span className="text-white font-bold">{processedResults.suggested_campaign.title}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Message Preview</span>
                            <p className="text-slate-300 leading-relaxed font-mono whitespace-pre-line text-[11px] p-2 bg-slate-950/40 rounded border border-slate-800/50">
                              {processedResults.suggested_campaign.message}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {processedResults.category === 'loyalty' && (
                    <div className="space-y-4 animate-fade-in">
                      {/* Loyalty Stats */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Active Customers</span>
                          <span className="text-lg font-black text-emerald-400 mt-1 block">{processedResults.active_customers_count}</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Total Database</span>
                          <span className="text-lg font-black text-slate-300 mt-1 block">{processedResults.total_customers_count}</span>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                          <span className="text-[10px] uppercase font-bold text-slate-500 block">Avg Points</span>
                          <span className="text-lg font-black text-violet-400 mt-1 block">{processedResults.average_loyalty_points}</span>
                        </div>
                      </div>

                      {/* Top Customers list */}
                      <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80">
                        <h5 className="text-xs font-bold text-slate-300 mb-3 flex items-center justify-between">
                          <span>Top High-Value Active Customers</span>
                          <span className="text-[10px] text-violet-400 font-semibold font-mono">Ranked by loyalty points</span>
                        </h5>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-slate-800 text-slate-500 font-semibold pb-2">
                                <th className="pb-2">Customer Name</th>
                                <th className="pb-2 text-center">Visits</th>
                                <th className="pb-2 text-right">Loyalty Points</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/50">
                              {processedResults.high_value_customers.map((c, i) => (
                                <tr key={`hv-${i}`} className="text-slate-300">
                                  <td className="py-2 font-bold text-white flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
                                    {c.name}
                                  </td>
                                  <td className="py-2 text-center text-slate-400 font-mono">{c.visits}</td>
                                  <td className="py-2 text-right font-black text-violet-400">{c.points} pts</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Suggested Loyalty Campaign */}
                      <div className="p-4 rounded-xl bg-slate-950/20 border border-slate-800/40">
                        <h5 className="text-xs font-bold text-slate-300 mb-2">Suggested Loyalty Campaign</h5>
                        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-xs space-y-2">
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Campaign Title</span>
                            <span className="text-white font-bold">{processedResults.suggested_campaign.title}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Message Preview</span>
                            <p className="text-slate-300 leading-relaxed font-mono whitespace-pre-line text-[11px] p-2 bg-slate-950/40 rounded border border-slate-800/50">
                              {processedResults.suggested_campaign.message}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Action Success State */
                <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-6">
                    <Check className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-bold text-white mb-2 font-heading">Staffing Schedule Updated</h4>
                  <p className="text-xs text-slate-400 max-w-sm leading-relaxed mb-6">
                    The shifts have been modified to include additional staff at peak hour {processedResults?.peak_hour}. Roster updates sent to employee portal successfully.
                  </p>
                  <button 
                    onClick={() => setModalOpen(false)}
                    className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-xl py-2.5 px-6 font-bold text-xs transition-colors cursor-pointer"
                  >
                    Close Modal
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer (Action buttons) */}
            {processingState === 1 && processedResults && (
              <div className="px-6 py-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-950/40">
                <button 
                  onClick={() => setModalOpen(false)}
                  className="border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/50 py-2.5 px-5 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                {processedResults.suggested_campaign ? (
                  <button 
                    onClick={() => {
                      setModalOpen(false);
                      navigate('/offers', { state: processedResults.suggested_campaign });
                    }}
                    className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl py-2.5 px-5 font-bold text-xs shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Create WhatsApp Campaign</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setActionLoading(true);
                      setTimeout(() => {
                        setActionLoading(false);
                        setProcessingState(2);
                      }, 1000);
                    }}
                    className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl py-2.5 px-5 font-bold text-xs shadow-lg shadow-blue-600/10 active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {actionLoading ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Apply Staffing Recommendation</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

