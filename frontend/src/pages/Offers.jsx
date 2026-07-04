import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  MessageSquare, 
  Send, 
  Clock, 
  CheckCircle, 
  Eye, 
  Ticket, 
  Plus,
  Users
} from 'lucide-react';
import { offersApi } from '../utils/api';

export default function Offers() {
  const location = useLocation();
  const prefill = location.state || {};

  const [campaigns, setCampaigns] = useState([]);
  const [stats, setStats] = useState({
    sent_today: 0,
    open_rate: 0,
    total_redemptions: 0
  });
  
  const [title, setTitle] = useState(prefill.title || '');
  const [message, setMessage] = useState(prefill.message || '');
  const [segment, setSegment] = useState(prefill.segment || 'all');
  const [scheduleTime, setScheduleTime] = useState('12:00');
  const [loadingType, setLoadingType] = useState(null); // 'send' or 'schedule'
  const [loadingStatsAndCampaigns, setLoadingStatsAndCampaigns] = useState(true);
  const [isScheduling, setIsScheduling] = useState(false);

  const fetchData = async () => {
    try {
      const campaignsData = await offersApi.getAll();
      const statsData = await offersApi.getStats();
      setCampaigns(campaignsData || []);
      setStats(statsData || { sent_today: 0, open_rate: 0, total_redemptions: 0 });
    } catch (err) {
      console.error("Failed to load offers stats/campaigns:", err);
    } finally {
      setLoadingStatsAndCampaigns(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateCampaign = async (e, type) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      alert('Please fill out both the Title and Message fields.');
      return;
    }

    setLoadingType(type);

    let schedule_at = null;
    if (type === 'schedule') {
      const [hours, minutes] = scheduleTime.split(':');
      const now = new Date();
      const sched = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(hours), parseInt(minutes));
      // If the time is in the past, schedule it for tomorrow
      if (sched.getTime() <= now.getTime()) {
        sched.setDate(sched.getDate() + 1);
      }
      schedule_at = sched.toISOString();
    }

    try {
      await offersApi.send({
        title,
        message,
        segment,
        schedule_at
      });
      
      setTitle('');
      setMessage('');
      setIsScheduling(false);
      alert(type === 'send' ? 'Campaign triggered successfully!' : 'Campaign scheduled successfully!');
      fetchData(); // reload campaigns and stats
    } catch (err) {
      console.error(err);
      alert(`Failed to create campaign: ${err.message}`);
    } finally {
      setLoadingType(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'sent':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'scheduled':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      default:
        return 'bg-slate-800 text-slate-400 border border-slate-705';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white">WhatsApp Marketing & Offers</h2>
        <p className="text-xs text-slate-400 mt-1">
          Broadcast personalized coupons and store updates to customer segments via automated WhatsApp.
        </p>
      </div>

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Messages Sent */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 flex justify-between items-center">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Sent Today</span>
            <span className="text-2xl font-black text-white mt-1 block">{stats.sent_today}</span>
            <span className="text-[10px] text-slate-500 font-semibold block mt-1">Free balance: 5,000 / month</span>
          </div>
          <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15">
            <Send className="w-5 h-5" />
          </div>
        </div>

        {/* Open Rate */}
        <div className="glass-card rounded-2xl p-5 border border-slate-800 flex justify-between items-center">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Avg. Open Rate</span>
            <span className="text-2xl font-black text-emerald-400 mt-1 block">{stats.open_rate}%</span>
            <span className="text-[10px] text-slate-500 font-semibold block mt-1">Industry standard: ~22%</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
            <Eye className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Form and campaigns List */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        
        {/* Create Campaign Composer (40%) */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-5 md:p-6 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-1">
            <Plus className="w-5 h-5 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Create WhatsApp Campaign</h3>
          </div>

          <form className="space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Campaign Name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Tuesday Flat 20% Discount"
                className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 px-3.5 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-semibold"
              />
            </div>

            {/* Segment Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Target Customer Segment
              </label>
              <div className="relative">
                <select
                  value={segment}
                  onChange={(e) => setSegment(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 px-3.5 text-white text-xs focus:outline-none focus:border-blue-500 transition-all font-semibold appearance-none cursor-pointer"
                >
                  <option value="all">All Customers</option>
                  <option value="active">Active Customers</option>
                  <option value="at_risk">At Risk Customers</option>
                  <option value="lapsed">Lapsed Customers</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                  <Users className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Message Area */}
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between">
                <span>Message Text</span>
                <span className="text-[10px] text-slate-500 lowercase">{message.length}/1000 chars</span>
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows="4"
                placeholder="Compose WhatsApp message. Tip: Use *bold* for emphasis."
                className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all font-medium resize-none leading-relaxed"
              ></textarea>
            </div>

            {/* Action / Scheduling Selector Section */}
            {!isScheduling ? (
              /* Default State: Send Now / Toggle Schedule */
              <div className="grid grid-cols-2 gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={(e) => handleCreateCampaign(e, 'send')}
                  disabled={loadingType !== null}
                  className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl py-3 px-4 font-bold text-xs shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer border-0"
                >
                  {loadingType === 'send' ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Now</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsScheduling(true)}
                  disabled={loadingType !== null}
                  className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl py-3 px-4 font-bold text-xs shadow-lg shadow-blue-600/10 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer border-0"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Schedule</span>
                </button>
              </div>
            ) : (
              /* Scheduling Open State */
              <div className="space-y-3.5 p-4 rounded-2xl bg-slate-950 border border-slate-800/80 pt-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Choose Delivery Time (Today/Tomorrow)
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-white text-xs focus:outline-none focus:border-blue-500 font-mono font-semibold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsScheduling(false)}
                    className="border border-slate-800 hover:bg-slate-800 text-slate-400 rounded-xl py-2.5 font-bold text-xs active:scale-[0.98] transition-all cursor-pointer text-center bg-transparent"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCreateCampaign(e, 'schedule')}
                    disabled={loadingType !== null}
                    className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white border-0 rounded-xl py-2.5 font-bold text-xs shadow-lg active:scale-[0.98] transition-all cursor-pointer text-center flex items-center justify-center"
                  >
                    {loadingType === 'schedule' ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      "Confirm & Schedule"
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Recent Campaigns table (60%) */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-4.5 h-4.5 text-blue-400" />
              Recent Broadcast Campaigns
            </h3>
            <span className="text-[10px] text-slate-500 font-semibold">Total: {campaigns.length} campaigns</span>
          </div>

          <div className="overflow-x-auto">
            {loadingStatsAndCampaigns ? (
              <div className="text-center py-8 text-xs text-slate-400 font-medium">
                Loading campaigns...
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/30 text-slate-400 font-bold uppercase tracking-wider select-none">
                    <th className="px-4 py-3">Campaign Name</th>
                    <th className="px-4 py-3">Target Audience</th>
                    <th className="px-4 py-3">Delivered At</th>
                    <th className="px-4 py-3 text-center">Open Rate</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {campaigns.length > 0 ? (
                    campaigns.map((camp) => {
                      const openRateVal = camp.sent_count > 0 ? `${((camp.open_count / camp.sent_count) * 100).toFixed(1)}%` : '—';
                      const deliveredAtStr = camp.status === 'scheduled' && camp.scheduled_at 
                        ? `Scheduled: ${new Date(camp.scheduled_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                        : new Date(camp.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                      
                      return (
                        <tr key={camp.id} className="hover:bg-slate-900/20 transition-colors select-none">
                          <td className="px-4 py-3.5 font-bold text-white">{camp.title}</td>
                          <td className="px-4 py-3.5 text-slate-300 font-medium capitalize">{camp.segment ? camp.segment.replace('_', ' ') + ' segment' : camp.sentTo || '—'}</td>
                          <td className="px-4 py-3.5 text-slate-400 font-mono font-semibold">{deliveredAtStr}</td>
                          <td className="px-4 py-3.5 text-center font-bold text-emerald-400">{openRateVal}</td>
                          <td className="px-4 py-3.5 text-right">
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider inline-block ${getStatusBadge(camp.status)}`}>
                              {camp.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-slate-500 font-medium">
                        No campaign history found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
