import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { 
  Download, 
  Calendar, 
  TrendingUp, 
  Clock, 
  FileText, 
  Sparkles, 
  Award,
  ArrowUpRight
} from 'lucide-react';
import { reportsApi, reportsSummaryApi, footfallApi } from '../utils/api';

export default function Reports() {
  const [dateRange, setDateRange] = useState('This Week');
  const [downloading, setDownloading] = useState(false);
  const [aiInsightText, setAiInsightText] = useState('');
  const [loadingInsight, setLoadingInsight] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [summary, setSummary] = useState({
    total_footfall: 0,
    avg_daily_visitors: 0,
    best_day: 'N/A',
    best_hour: 'N/A',
    vs_previous_period_percent: 0
  });

  const [weeklyData, setWeeklyData] = useState([]);
  const [salesData, setSalesData] = useState([]);

  // Fetch report summary KPI data
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        let data;
        if (dateRange === 'This Month') {
          data = await reportsSummaryApi.getMonthlySummary();
        } else if (dateRange === 'Custom') {
          data = await reportsSummaryApi.getCustomSummary(startDate, endDate);
        } else {
          // 'This Week'
          data = await reportsSummaryApi.getWeeklySummary();
        }
        if (data) {
          setSummary(data);
        }
      } catch (err) {
        console.error("Failed to fetch report summary:", err);
      }
    };
    fetchSummary();
  }, [dateRange, startDate, endDate]);

  // Fetch comparison data for charts dynamically (both Traffic and Sales)
  useEffect(() => {
    const fetchComparisonData = async () => {
      try {
        // 1. Fetch both daily traffic and daily sales history records from backend
        const [dailyRecords, dailySales] = await Promise.all([
          reportsApi.getDailyReport(),
          reportsApi.getDailySalesReport()
        ]);
        
        if (!dailyRecords || dailyRecords.length === 0) return;

        // Helper to format Date objects as 'YYYY-MM-DD' local date strings
        const toLocalISOString = (dt) => {
          return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        };

        // Helper to map date to visitors from backend response
        const recordMap = new Map();
        dailyRecords.forEach(item => {
          const dStr = typeof item.day === 'string' ? item.day.split('T')[0] : toLocalISOString(new Date(item.day));
          recordMap.set(dStr, item.visitors);
        });

        // Helper to map date to sales amount from backend response
        const salesMap = new Map();
        if (dailySales && dailySales.length > 0) {
          dailySales.forEach(item => {
            const dStr = typeof item.day === 'string' ? item.day.split('T')[0] : toLocalISOString(new Date(item.day));
            salesMap.set(dStr, item.revenue);
          });
        }

        // 2. Determine date bounds for current and previous periods
        let curDays = 7;
        let startCur = new Date();
        let endCur = new Date();

        if (dateRange === 'This Month') {
          curDays = 30;
          startCur.setDate(endCur.getDate() - 29);
        } else if (dateRange === 'Custom') {
          const s = new Date(startDate);
          const e = new Date(endDate);
          curDays = Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1);
          startCur = s;
          endCur = e;
        } else {
          // 'This Week'
          curDays = 7;
          startCur.setDate(endCur.getDate() - 6);
        }

        // 3. Generate daily comparisons for both charts
        const trafficList = [];
        const salesList = [];
        const dayNamesShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        for (let i = 0; i < curDays; i++) {
          const curDate = new Date(startCur);
          curDate.setDate(startCur.getDate() + i);
          const curDateStr = toLocalISOString(curDate);

          const prevDate = new Date(curDate);
          prevDate.setDate(curDate.getDate() - curDays);
          const prevDateStr = toLocalISOString(prevDate);

          // Get counts or default to 0
          const countThis = recordMap.get(curDateStr) || 0;
          const countPrev = recordMap.get(prevDateStr) || 0;

          // Get revenue or default to 0
          const revThis = salesMap.get(curDateStr) || 0;
          const revPrev = salesMap.get(prevDateStr) || 0;

          // Generate a user-friendly label
          let label = '';
          if (dateRange === 'This Week') {
            label = dayNamesShort[curDate.getDay()];
          } else if (dateRange === 'This Month') {
            label = curDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
          } else {
            label = curDate.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
          }

          trafficList.push({
            day: label,
            thisWeek: countThis,
            lastWeek: countPrev
          });

          salesList.push({
            day: label,
            thisPeriod: Math.round(revThis),
            lastPeriod: Math.round(revPrev)
          });
        }

        setWeeklyData(trafficList);
        setSalesData(salesList);
      } catch (err) {
        console.error("Failed to build comparison charts data:", err);
      }
    };
    fetchComparisonData();
  }, [dateRange, startDate, endDate]);

  // Fetch real insights from backend
  useEffect(() => {
    reportsApi.getAiInsight()
      .then((data) => {
        if (data && data.length > 0) {
          const formattedText = data.map((item) => `• ${item.insight} (Expected Impact: ${item.impact})`).join('\n');
          setAiInsightText(formattedText);
        } else {
          setAiInsightText('• Keep track of peak hours to schedule store staffing.\n• Roll out custom campaigns during slower mid-week slots to drive conversions.');
        }
      })
      .catch((err) => {
        console.error("Failed to fetch reports AI insights:", err);
        setAiInsightText('• Keep track of peak hours to schedule store staffing.\n• Roll out custom campaigns during slower mid-week slots to drive conversions.');
      })
      .finally(() => {
        setLoadingInsight(false);
      });
  }, []);

  const chartToPng = async (chartId) => {
    const el = document.getElementById(chartId);
    if (!el) return null;
    try {
      // Use html2canvas-pro to capture the chart, enforcing a professional dark slate background
      // so all Recharts legends, coordinates, labels, and grid lines are perfectly rendered.
      const canvas = await html2canvas(el, {
        scale: 2, // High resolution
        useCORS: true,
        backgroundColor: '#0b0f19', // Dashboard dark layout background color
        logging: false
      });
      return canvas.toDataURL('image/png');
    } catch (err) {
      console.error("Failed to render chart to canvas:", err);
      return null;
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      // 1. Get the chart elements and convert to high-res PNG images using html2canvas-pro
      const [trafficImg, salesImg] = await Promise.all([
        chartToPng('traffic-chart'),
        chartToPng('sales-chart')
      ]);
      
      // 2. Initialize PDF Layout (Standard A4 Size: 210mm x 297mm)
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;
      const contentWidth = pageWidth - 2 * margin; // 180mm
      
      // ==========================================
      // PAGE 1: Executive Overview & Charts
      // ==========================================
      
      // Corporate Header
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(30, 58, 138); // Royal Blue #1e3a8a
      pdf.text("RETAILSENSE AI PLATFORM", margin, 18);
      
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(16);
      pdf.setTextColor(17, 24, 39); // Charcoal #111827
      pdf.text("EXECUTIVE PERFORMANCE REPORT", margin, 26);
      
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(107, 114, 128); // Slate Gray #6b7280
      const timestampStr = new Date().toLocaleString('en-IN', { hour12: true });
      pdf.text(`Report Period: ${dateRange}  |  Generated on: ${timestampStr}`, margin, 32);
      
      // Header Divider Line
      pdf.setDrawColor(30, 58, 138);
      pdf.setLineWidth(0.4);
      pdf.line(margin, 35, pageWidth - margin, 35);
      
      // Summary KPIs Box (Zebra-filled box)
      pdf.setFillColor(248, 250, 252); // Light slate background #f8fafc
      pdf.setDrawColor(226, 232, 240); // border #e2e8f0
      pdf.setLineWidth(0.2);
      pdf.rect(margin, 40, contentWidth, 30, "FD");
      
      // Metric Titles
      pdf.setTextColor(71, 85, 105); // #475569
      pdf.setFontSize(7.5);
      pdf.setFont("helvetica", "bold");
      pdf.text("TOTAL FOOTFALL", margin + 6, 46);
      pdf.text("DAILY AVERAGE", margin + 46, 46);
      pdf.text("BEST DAY", margin + 86, 46);
      pdf.text("BEST HOUR", margin + 136, 46);
      
      // Metric Values
      pdf.setTextColor(17, 24, 39);
      pdf.setFontSize(12);
      pdf.text(String(summary.total_footfall), margin + 6, 53);
      pdf.text(String(summary.avg_daily_visitors), margin + 46, 53);
      
      pdf.setFontSize(9.5);
      const cleanBestDay = summary.best_day ? summary.best_day.split(' (')[0] : 'N/A';
      pdf.text(cleanBestDay, margin + 86, 53);
      pdf.text(summary.best_hour, margin + 136, 53);
      
      // Metric Sub-labels
      pdf.setFontSize(7.5);
      pdf.setTextColor(107, 114, 128);
      pdf.setFont("helvetica", "normal");
      
      const vsPrevText = summary.vs_previous_period_percent >= 0 
        ? `+${summary.vs_previous_period_percent}% vs last period` 
        : `${summary.vs_previous_period_percent}% vs last period`;
      pdf.text(vsPrevText, margin + 6, 61);
      pdf.text("Active Cameras: 4", margin + 46, 61);
      pdf.text("Highest Traffic Day", margin + 86, 61);
      pdf.text("Peak Footfall Slot", margin + 136, 61);
      
      // Section: Footfall Chart
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(30, 58, 138);
      pdf.text("Daily Traffic Comparison (Visitor Flow)", margin, 81);
      if (trafficImg) {
        pdf.addImage(trafficImg, 'PNG', margin, 85, contentWidth, 72);
      } else {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, 85, contentWidth, 72, "F");
        pdf.setTextColor(107, 114, 128);
        pdf.text("Daily Traffic Chart", margin + 70, 120);
      }
      
      // Section: Revenue Chart
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(30, 58, 138);
      pdf.text("Daily Store Billing Sales Analysis (INR)", margin, 171);
      if (salesImg) {
        pdf.addImage(salesImg, 'PNG', margin, 175, contentWidth, 72);
      } else {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, 175, contentWidth, 72, "F");
        pdf.setTextColor(107, 114, 128);
        pdf.text("Daily Revenue Chart", margin + 70, 210);
      }
      
      // Footer page 1
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.line(margin, 276, pageWidth - margin, 276);
      
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(156, 163, 175);
      pdf.text("RetailSense AI  •  Confidential Performance Report  •  Internal Use Only", margin, 282);
      pdf.text("Page 1 of 2", pageWidth - margin - 15, 282);
      
      // ==========================================
      // PAGE 2: Daily Analytics Breakdown Table
      // ==========================================
      pdf.addPage();
      
      // Header Page 2
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(30, 58, 138);
      pdf.text("RETAILSENSE AI PLATFORM", margin, 18);
      
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.setTextColor(17, 24, 39);
      pdf.text("DAILY ANLYTICS BREAKDOWN DETAILS", margin, 25);
      
      pdf.setDrawColor(30, 58, 138);
      pdf.setLineWidth(0.4);
      pdf.line(margin, 28, pageWidth - margin, 28);
      
      // Draw Table
      let tableY = 36;
      const rowHeight = 7.0;
      
      // Table Header row (filled Royal Blue)
      pdf.setFillColor(30, 58, 138);
      pdf.rect(margin, tableY, contentWidth, rowHeight, "F");
      
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(8);
      pdf.setFont("helvetica", "bold");
      pdf.text("Period Date / Day", margin + 5, tableY + 4.8);
      pdf.text("Footfall (Current)", margin + 65, tableY + 4.8, { align: "right" });
      pdf.text("Footfall (Previous)", margin + 115, tableY + 4.8, { align: "right" });
      pdf.text("Sales Revenue (INR)", margin + 175, tableY + 4.8, { align: "right" });
      
      tableY += rowHeight;
      
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      
      for (let j = 0; j < weeklyData.length; j++) {
        // Zebra striping
        if (j % 2 === 0) {
          pdf.setFillColor(255, 255, 255);
        } else {
          pdf.setFillColor(248, 250, 252);
        }
        pdf.rect(margin, tableY, contentWidth, rowHeight, "F");
        
        pdf.setTextColor(17, 24, 39);
        const tItem = weeklyData[j];
        const sItem = salesData[j] || { thisPeriod: 0 };
        
        pdf.text(tItem.day, margin + 5, tableY + 4.8);
        pdf.text(String(tItem.thisWeek), margin + 65, tableY + 4.8, { align: "right" });
        pdf.text(String(tItem.lastWeek), margin + 115, tableY + 4.8, { align: "right" });
        pdf.text(`Rs. ${sItem.thisPeriod.toLocaleString('en-IN')}`, margin + 175, tableY + 4.8, { align: "right" });
        
        tableY += rowHeight;
        
        // Prevent drawing off page bounds
        if (tableY > 265) {
          break;
        }
      }
      
      // Footer page 2
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.line(margin, 276, pageWidth - margin, 276);
      
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(156, 163, 175);
      pdf.text("RetailSense AI  •  Confidential Performance Report  •  Internal Use Only", margin, 282);
      pdf.text("Page 2 of 2", pageWidth - margin - 15, 282);
      
      // Save
      const filename = `RetailSense_Report_${dateRange.replace(' ', '_')}.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert(`Error generating report: ${err.message}`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6" id="report-content">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Platform Reports</h2>
          <p className="text-xs text-slate-400 mt-1">
            Export detailed footfall distributions, demographics flow, and campaign conversion indicators.
          </p>
        </div>
        
        {/* Date Selector and Download PDF */}
        <div className="flex flex-wrap items-center gap-3 no-print">
          <div className="flex bg-slate-900/60 p-1 border border-slate-800 rounded-xl">
            {['This Week', 'This Month', 'Custom'].map((range) => (
              <button
                key={range}
                onClick={() => setDateRange(range)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  dateRange === range 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          {dateRange === 'Custom' && (
            <div className="flex items-center gap-2 bg-slate-900/60 p-1 border border-slate-800 rounded-xl animate-in slide-in-from-right-4 duration-300">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent border-0 text-white text-xs px-2 py-1 focus:outline-none font-semibold cursor-pointer [color-scheme:dark]"
              />
              <span className="text-slate-500 text-xs font-bold px-1">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent border-0 text-white text-xs px-2 py-1 focus:outline-none font-semibold cursor-pointer [color-scheme:dark]"
              />
            </div>
          )}

          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs px-4.5 py-2.5 rounded-xl shadow-lg shadow-blue-600/10 active:scale-[0.98] transition-all cursor-pointer"
          >
            {downloading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{downloading ? 'Downloading...' : 'PDF Report'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Footfall */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Footfall</span>
          <div className="flex justify-between items-end mt-2">
            <span className="text-2xl font-black text-white font-mono">{summary.total_footfall}</span>
            <span className={`text-xs font-bold flex items-center mb-1 ${summary.vs_previous_period_percent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
              {summary.vs_previous_period_percent !== null ? `${summary.vs_previous_period_percent >= 0 ? '+' : ''}${summary.vs_previous_period_percent}%` : '0%'} vs last period
            </span>
          </div>
        </div>

        {/* Average Daily Visitors */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Avg. Daily Visitors</span>
          <div className="flex justify-between items-end mt-2">
            <span className="text-2xl font-black text-white font-mono">{summary.avg_daily_visitors}</span>
            <span className="text-slate-500 text-[10px] font-bold uppercase mb-1">active cameras: 4</span>
          </div>
        </div>

        {/* Best Day */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Best Day</span>
          <div className="flex items-center gap-2 mt-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold text-white leading-tight">{summary.best_day}</span>
          </div>
        </div>

        {/* Best Hour */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Best Hour</span>
          <div className="flex items-center gap-2 mt-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-white leading-tight">{summary.best_hour}</span>
          </div>
        </div>
      </div>

      {/* Comparison Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Footfall Trend Chart */}
        <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white">Daily Traffic Comparison</h3>
              <p className="text-xs text-slate-400 mt-1">Comparison of daily visitor counts between current period and previous period.</p>
            </div>
          </div>
          
          <div className="h-[280px] w-full" id="traffic-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorThis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorPrev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="#9ca3af" 
                  fontSize={10} 
                  tickLine={false} 
                  interval={weeklyData.length > 10 ? 4 : 0}
                />
                <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Area 
                  type="monotone" 
                  dataKey="thisWeek" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorThis)" 
                  name="This Period" 
                />
                <Area 
                  type="monotone" 
                  dataKey="lastWeek" 
                  stroke="#3b82f6" 
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fillOpacity={1} 
                  fill="url(#colorPrev)" 
                  name="Previous Period" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Trend Chart */}
        <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white">Daily Revenue Analysis (₹)</h3>
              <p className="text-xs text-slate-400 mt-1">Daily billing totals compared to the previous period to monitor sales spikes.</p>
            </div>
          </div>
          
          <div className="h-[280px] w-full" id="sales-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSalesThis" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorSalesPrev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="#9ca3af" 
                  fontSize={10} 
                  tickLine={false} 
                  interval={salesData.length > 10 ? 4 : 0}
                />
                <YAxis 
                  stroke="#9ca3af" 
                  fontSize={10} 
                  tickLine={false} 
                  tickFormatter={(v) => v >= 1000 ? `₹${(v/1000).toFixed(0)}k` : `₹${v}`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, '']}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                <Area 
                  type="monotone" 
                  dataKey="thisPeriod" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorSalesThis)" 
                  name="This Period" 
                />
                <Area 
                  type="monotone" 
                  dataKey="lastPeriod" 
                  stroke="#f59e0b" 
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fillOpacity={1} 
                  fill="url(#colorSalesPrev)" 
                  name="Previous Period" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* AI Weekly Insight Box */}
      <div className="glass-card rounded-2xl p-5 md:p-6 border border-blue-900/30 bg-blue-950/15 relative overflow-hidden select-none">
        <div className="absolute top-0 left-0 bottom-0 w-[4px] bg-blue-500"></div>
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15">
            <Sparkles className="w-5.5 h-5.5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              Weekly AI Intelligence Summary
              {loadingInsight && (
                <span className="text-[10px] text-slate-400 animate-pulse ml-2 font-normal">
                  Refreshing from Gemini...
                </span>
              )}
            </h4>
            <blockquote className="text-sm font-semibold text-slate-200 mt-2.5 leading-relaxed italic whitespace-pre-line">
              {aiInsightText}
            </blockquote>
          </div>
        </div>
      </div>

    </div>
  );
}
