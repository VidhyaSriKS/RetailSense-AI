import React, { useState, useEffect } from 'react';
import { 
  Search, 
  User, 
  Phone, 
  Calendar, 
  Award, 
  TrendingUp, 
  MessageSquare, 
  X, 
  Send,
  CheckCircle,
  FileText
} from 'lucide-react';
import { customersApi, offersApi } from '../utils/api';

export default function Customers() {
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [visits, setVisits] = useState([]);
  const [whatsAppMessage, setWhatsAppMessage] = useState('');
  const [messageSentStatus, setMessageSentStatus] = useState(false);

  // Fetch customers on search or mount
  useEffect(() => {
    let active = true;
    const fetchCustomers = async () => {
      setLoading(true);
      try {
        const data = await customersApi.getAll(searchTerm, null, 1, 100);
        if (active) {
          setCustomers(data.items || []);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load customers');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const delayDebounceFn = setTimeout(() => {
      fetchCustomers();
    }, 300);

    return () => {
      active = false;
      clearTimeout(delayDebounceFn);
    };
  }, [searchTerm]);

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
      case 'at_risk':
      case 'at risk':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
      case 'lapsed':
        return 'bg-red-500/10 text-red-400 border border-red-500/25';
      default:
        return 'bg-slate-800 text-slate-400 border border-slate-700';
    }
  };

  const handleRowClick = async (customer) => {
    setSelectedCustomer(customer);
    setWhatsAppMessage(`Hi ${customer.name}, we miss you at Ravi Fashion Store! Here is a flat 15% discount coupon on your next visit. Use coupon: WECOMEBACK15`);
    setMessageSentStatus(false);
    setVisits([]);
    
    try {
      const visitData = await customersApi.getVisits(customer.id);
      setVisits(visitData || []);
    } catch (err) {
      console.error('Failed to load customer visits:', err);
    }
  };

  const handleSendWhatsApp = async (e) => {
    e.preventDefault();
    if (!whatsAppMessage.trim() || !selectedCustomer) return;

    setMessageSentStatus(true);
    try {
      await offersApi.send({
        title: `Direct message to ${selectedCustomer.name}`,
        message: whatsAppMessage,
        segment: selectedCustomer.status, // matches backend expected segments
      });
      alert(`WhatsApp campaign successfully created and message sent to ${selectedCustomer.name}!`);
    } catch (err) {
      console.error(err);
      alert(`Failed to send WhatsApp message: ${err.message}`);
    } finally {
      setMessageSentStatus(false);
    }
  };

  const formatLastVisit = (dateStr) => {
    if (!dateStr) return 'Never';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6 relative min-h-[500px]">
      
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Loyalty & Customer Directory</h2>
        <p className="text-xs text-slate-400 mt-1">
          Search and view customer purchase history, accumulated loyalty points, and send targeted campaigns.
        </p>
      </div>

      {/* Main Content Layout (Table on left, details drawer on right if selected) */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        
        {/* Customer Table List (Takes 10 cols or 6 cols depending on drawer) */}
        <div className={`${selectedCustomer ? 'lg:col-span-6' : 'lg:col-span-10'} space-y-4 transition-all duration-300`}>
          
          {/* Search bar */}
          <div className="relative w-full md:max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search customers by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all font-medium"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white text-xs font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Table Container */}
          <div className="glass-card rounded-2xl border border-slate-800/80 overflow-hidden">
            <div className="overflow-x-auto">
              {loading && customers.length === 0 ? (
                <div className="px-5 py-8 text-center text-slate-400 font-medium">
                  Loading customers...
                </div>
              ) : error ? (
                <div className="px-5 py-8 text-center text-red-400 font-medium">
                  Error: {error}
                </div>
              ) : (
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 bg-slate-900/30 text-slate-400 font-semibold text-xs uppercase tracking-wider select-none">
                      <th className="px-5 py-4">Name</th>
                      <th className="px-5 py-4">Phone</th>
                      <th className="px-5 py-4 text-center">Visits</th>
                      <th className="px-5 py-4">Last Visit</th>
                      <th className="px-5 py-4 text-right">Points</th>
                      <th className="px-5 py-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {customers.length > 0 ? (
                      customers.map((c) => (
                        <tr 
                          key={c.id} 
                          onClick={() => handleRowClick(c)}
                          className={`hover:bg-slate-900/40 transition-colors cursor-pointer select-none ${
                            selectedCustomer?.id === c.id ? 'bg-slate-900/60 border-l-2 border-l-blue-500' : ''
                          }`}
                        >
                          <td className="px-5 py-4 font-bold text-white flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-300 font-bold uppercase">
                              {c.name.split(' ').map(n=>n[0]).join('')}
                            </div>
                            {c.name}
                          </td>
                          <td className="px-5 py-4 text-slate-400 font-mono text-xs">{c.phone}</td>
                          <td className="px-5 py-4 text-center text-slate-300 font-semibold">{c.total_visits}</td>
                          <td className="px-5 py-4 text-slate-400 text-xs font-semibold">{formatLastVisit(c.last_visit)}</td>
                          <td className="px-5 py-4 text-right font-mono font-bold text-blue-400">{c.loyalty_points} pts</td>
                          <td className="px-5 py-4 text-center">
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider inline-block ${getStatusBadge(c.status)}`}>
                              {c.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="px-5 py-8 text-center text-slate-500 font-medium">
                          No customers found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Drawer Side Panel (Takes 4 cols if active) */}
        {selectedCustomer && (
          <div className="lg:col-span-4 glass-card rounded-2xl border border-slate-800 shadow-2xl p-5 md:p-6 space-y-6 relative overflow-hidden animate-in slide-in-from-right duration-300">
            {/* Slide Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white leading-tight">{selectedCustomer.name}</h3>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedCustomer.phone}</span>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Loyalty Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-blue-400" />
                  Points Balance
                </span>
                <span className="text-xl font-black text-white block mt-1">{selectedCustomer.loyalty_points} <span className="text-xs text-blue-400 font-bold">PTS</span></span>
              </div>
              
              <div className="p-3.5 bg-slate-900/40 border border-slate-800/80 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-500 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  Estimated Spend
                </span>
                <span className="text-xl font-black text-emerald-400 block mt-1">
                  ₹{(selectedCustomer.total_visits * 1500).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Visit History Log */}
            <div>
              <h4 className="text-xs uppercase font-bold text-slate-500 mb-3 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                Recent Purchase Log ({visits.length})
              </h4>
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {visits.length > 0 ? (
                  visits.map((log, idx) => (
                    <div key={idx} className="p-3 bg-slate-900/30 border border-slate-850 rounded-xl text-xs space-y-1">
                      <div className="flex justify-between items-center text-slate-400 font-bold">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {new Date(log.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                        <span className="text-emerald-400 font-extrabold">+{log.points_earned} pts</span>
                      </div>
                      <p className="text-slate-300 font-medium leading-relaxed">{log.description}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 text-xs text-slate-500 font-medium">
                    No visit logs available for this customer.
                  </div>
                )}
              </div>
            </div>

            {/* Direct WhatsApp Campaign Composer */}
            <form onSubmit={handleSendWhatsApp} className="border-t border-slate-800 pt-5 space-y-4">
              <h4 className="text-xs uppercase font-bold text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                Send Direct WhatsApp Offer
              </h4>
              
              <textarea
                value={whatsAppMessage}
                onChange={(e) => setWhatsAppMessage(e.target.value)}
                rows="3"
                className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30 transition-all font-medium resize-none leading-relaxed"
              ></textarea>

              <button
                type="submit"
                disabled={messageSentStatus}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl py-3.5 px-4 font-bold text-xs shadow-lg shadow-emerald-600/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {messageSentStatus ? (
                  <>
                    <CheckCircle className="w-4 h-4 animate-bounce" />
                    <span>Delivering WhatsApp...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send WhatsApp Now</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
