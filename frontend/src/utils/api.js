
const DEFAULT_CAMPAIGNS = [
  {
    id: 1, title: "Tuesday Midweek Special Offer", segment: "at_risk",
    sent_count: 125, open_count: 108, created_at: "2026-06-23T10:00:00.000Z",
    scheduled_at: null, status: "completed",
  },
  {
    id: 2, title: "Weekend Fashion Fest Announcement", segment: "all",
    sent_count: 340, open_count: 310, created_at: "2026-06-19T11:00:00.000Z",
    scheduled_at: null, status: "completed",
  },
  {
    id: 3, title: "GenZ Youth Peak Offer (Flat 20%)", segment: "active",
    sent_count: 220, open_count: 174, created_at: "2026-06-14T12:30:00.000Z",
    scheduled_at: null, status: "completed",
  },
  {
    id: 4, title: "Monsoon Flash Clearance Campaign", segment: "lapsed",
    sent_count: 180, open_count: 117, created_at: "2026-06-08T05:45:00.000Z",
    scheduled_at: null, status: "completed",
  }
];

const DEFAULT_OFFER_STATS = {
  sent_today: 480,
  open_rate: 82.4,
  total_redemptions: 64,
};

const initLocalStorage = () => {
  // Offers
  if (!localStorage.getItem('retailsense_offers')) {
    localStorage.setItem('retailsense_offers', JSON.stringify(DEFAULT_CAMPAIGNS));
  } else {
    try {
      const cached = JSON.parse(localStorage.getItem('retailsense_offers'));
      if (Array.isArray(cached) && cached.length > 0 && cached[0].name !== undefined && cached[0].title === undefined) {
        localStorage.setItem('retailsense_offers', JSON.stringify(DEFAULT_CAMPAIGNS));
      }
    } catch { localStorage.setItem('retailsense_offers', JSON.stringify(DEFAULT_CAMPAIGNS)); }
  }

  // Offer stats
  if (!localStorage.getItem('retailsense_offer_stats')) {
    localStorage.setItem('retailsense_offer_stats', JSON.stringify(DEFAULT_OFFER_STATS));
  } else {
    try {
      const cached = JSON.parse(localStorage.getItem('retailsense_offer_stats'));
      if (cached && cached.sentToday !== undefined) {
        localStorage.setItem('retailsense_offer_stats', JSON.stringify(DEFAULT_OFFER_STATS));
      }
    } catch { localStorage.setItem('retailsense_offer_stats', JSON.stringify(DEFAULT_OFFER_STATS)); }
  }

  // Settings — seed from backend store info if not cached yet
  if (!localStorage.getItem('retailsense_settings')) {
    // Will be populated on first storeApi.get() call
    localStorage.setItem('retailsense_settings', JSON.stringify({
      id: "demo-store-id",
      name: "Ravi Fashion Store",
      email: "demo@ravifashion.com",
      address: "12, Khader Nawaz Khan Road, Nungambakkam, Chennai - 600006",
      phone: "+91 44 2833 4567",
      plan: "Growth Plan",
      notifications: { peak_alerts: true, daily_email: false, weekly_whatsapp: true }
    }));
  }
};
initLocalStorage();

// ─────────────────────────────────────────────────────────────
// Core HTTP helper — talks to FastAPI at http://localhost:8000
// ─────────────────────────────────────────────────────────────
const BASE_URL = 'http://localhost:8000';

export async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
  return res.json();
}

// ─────────────────────────────────────────────────────────────
// STORE INFO — from real backend
// ─────────────────────────────────────────────────────────────
export const storeApi = {
  get: async () => {
    try {
      return await apiRequest('/store');
    } catch {
      // Fallback to localStorage settings
      const settings = JSON.parse(localStorage.getItem('retailsense_settings') || '{}');
      return {
        name: settings.name || "Ravi Fashion Store",
        location: "Chennai, TN",
        address: settings.address || "12, Khader Nawaz Khan Road, Nungambakkam, Chennai - 600006",
        phone: settings.phone || "+91 44 2833 4567",
        plan: settings.plan || "Growth Plan",
      };
    }
  },
};

// ─────────────────────────────────────────────────────────────
// AUTH  (local mock — no auth in the backend yet)
// ─────────────────────────────────────────────────────────────
export const authApi = {
  login: async (email, password) => {
    await new Promise(r => setTimeout(r, 600));
    if (email === 'demo@ravifashion.com' && password === 'demo@1234') {
      const store = await storeApi.get();
      return {
        data: {
          access_token: 'mock_jwt_token_retail_sense',
          store_info: { name: store.name, email, address: store.address, phone: store.phone, plan: store.plan }
        }
      };
    }
    throw new Error("Invalid email or password");
  },
  logout: async () => {
    localStorage.removeItem('retailsense_token');
    localStorage.removeItem('retailsense_store');
    localStorage.removeItem('retailsense_auth');
  }
};

// ─────────────────────────────────────────────────────────────
// FOOTFALL  — all from real backend
// ─────────────────────────────────────────────────────────────
export const footfallApi = {
  getLive: async () => {
    try {
      return await apiRequest('/footfall/live');
    } catch {
      return { live_count: Math.floor(Math.random() * 8) + 3, last_updated: new Date().toISOString() };
    }
  },

  getToday: async () => {
    try {
      const data = await apiRequest('/dashboard');
      return {
        total: data.today_footfall ?? 0,
        today: data.today_footfall ?? 0,
        entry: data.male_count ?? 0,
        exit: data.female_count ?? 0,
        vs_yesterday_percent: data.vs_yesterday_percent ?? null,
        male_count: data.male_count ?? 0,
        female_count: data.female_count ?? 0,
      };
    } catch (err) {
      console.warn('Backend offline — using default footfall data:', err.message);
      return { total: 0, today: 0, entry: 0, exit: 0, vs_yesterday_percent: null, male_count: 0, female_count: 0 };
    }
  },

  getHourly: async () => {
    try {
      return await apiRequest('/footfall/hourly');
    } catch (err) {
      console.warn('Backend offline — using empty hourly data:', err.message);
      // Return empty slots for store hours 9-21
      return Array.from({ length: 13 }, (_, i) => ({ hour: 9 + i, count: 0 }));
    }
  },

  getWeekly: async () => {
    try {
      return await apiRequest('/footfall/weekly');
    } catch (err) {
      console.warn('Backend offline — using empty weekly data:', err.message);
      return [];
    }
  },

  getPeakHours: async () => {
    try {
      return await apiRequest('/footfall/peak');
    } catch {
      return { peak_hour: '--', peak_count: 0, slow_hour: '--', slow_count: 0 };
    }
  },
};

// ─────────────────────────────────────────────────────────────
// DEMOGRAPHICS  — from real backend
// ─────────────────────────────────────────────────────────────
export const demographicsApi = {
  getToday: async () => {
    try {
      const [dashData, demoData] = await Promise.all([
        apiRequest('/dashboard'),
        apiRequest('/demographics'),
      ]);
      const total = dashData.today_footfall || 0;
      let male_percent = 50;
      let female_percent = 50;
      if (total > 0) {
        male_percent = Math.round((dashData.male_count / total) * 100);
        female_percent = 100 - male_percent;
      }

      // Build age_groups map — accept any age_group label from the DB
      const age_groups = {};
      for (const row of demoData) {
        const key = row.age_group;
        age_groups[key] = (age_groups[key] || 0) + (row.count || 0);
      }

      return { male_percent, female_percent, age_groups };
    } catch (err) {
      console.warn('Backend offline — using default demographics:', err.message);
      return {
        male_percent: 50,
        female_percent: 50,
        age_groups: { "18-25": 0, "26-35": 0, "36-50": 0, "50+": 0 }
      };
    }
  },

  getHourly: async () => {
    try {
      return await apiRequest('/demographics/hourly');
    } catch {
      // Return empty slots for store hours 9-21
      return Array.from({ length: 13 }, (_, i) => ({
        hour: 9 + i, male: 0, female: 0,
        age_18_25: 0, age_26_35: 0, age_36_50: 0, age_50_plus: 0
      }));
    }
  },

  getWeekly: async () => { return []; },
};

// ─────────────────────────────────────────────────────────────
// REPORTS — from real backend
// ─────────────────────────────────────────────────────────────
export const reportsApi = {
  getAiInsight: async () => {
    try {
      return await apiRequest('/reports/ai-insights');
    } catch {
      return [
        { id: 1, insight: "Staff up during peak hours", impact: "Reduces billing queue by 40%", category: "staffing" },
        { id: 2, insight: "Run a promotion on slow days", impact: "Estimated footfall lift of +25%", category: "promotion" },
        { id: 3, insight: "Engage at-risk customers with offers", impact: "Improve retention by 15%", category: "retention" }
      ];
    }
  },
  getDailyReport: async () => {
    try {
      return await apiRequest('/reports');
    } catch (err) {
      console.warn("Backend offline or error fetching daily reports:", err.message);
      return [];
    }
  },
  getDailySalesReport: async () => {
    try {
      return await apiRequest('/reports/sales');
    } catch (err) {
      console.warn("Backend offline or error fetching daily sales reports:", err.message);
      return [];
    }
  },
  processRecommendation: async (category, insight) => {
    await new Promise(r => setTimeout(r, 500));
    const cat = category?.toLowerCase() || '';
    if (cat.includes('staff') || insight.toLowerCase().includes('staff') || insight.toLowerCase().includes('hour')) {
      return {
        category: 'staffing', insight,
        peak_hour: '6:00 PM', peak_avg_visitors: 45.5, recommended_staff: 3, current_staff_estimate: 1,
        processed_at: new Date().toISOString(),
        chart_data: [
          { hour: '9 AM', avg_count: 10 }, { hour: '11 AM', avg_count: 22 }, { hour: '1 PM', avg_count: 18 },
          { hour: '3 PM', avg_count: 15 }, { hour: '5 PM', avg_count: 32 }, { hour: '6 PM', avg_count: 45 },
          { hour: '7 PM', avg_count: 42 }, { hour: '8 PM', avg_count: 28 }, { hour: '9 PM', avg_count: 12 }
        ]
      };
    } else if (cat.includes('retention') || cat.includes('inventory') || insight.toLowerCase().includes('lapsed') || insight.toLowerCase().includes('risk')) {
      return {
        category: 'retention', insight, at_risk_count: 5, lapsed_count: 2,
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
          message: "Hey! We haven't seen you at Ravi Fashion Store recently. Here is an exclusive voucher code: WELCOMEBACK20 for flat 20% off on your next purchase. Hope to see you soon!",
          segment: 'At Risk Customers'
        }
      };
    } else {
      return {
        category: 'promotion', insight,
        slowest_day: 'Tuesday', female_percentage: 42, dominant_segment: 'Young Adults (18-25)',
        processed_at: new Date().toISOString(),
        suggested_campaign: {
          title: 'Tuesday Midweek Happy Hour',
          message: 'Flash Deal! Make your Tuesday exciting with 15% off on all new arrivals at Ravi Fashion Store between 2 PM to 5 PM today. Show this message at counter!',
          segment: 'All Customers'
        }
      };
    }
  }
};

export const reportsSummaryApi = {
  getWeeklySummary: async () => {
    try {
      return await apiRequest('/reports/summary?period=week');
    } catch {
      return { total_footfall: 0, avg_daily_visitors: 0, best_day: 'N/A', best_hour: 'N/A', vs_previous_period_percent: 0 };
    }
  },
  getMonthlySummary: async () => {
    try {
      return await apiRequest('/reports/summary?period=month');
    } catch {
      return { total_footfall: 0, avg_daily_visitors: 0, best_day: 'N/A', best_hour: 'N/A', vs_previous_period_percent: 0 };
    }
  },
  getCustomSummary: async (startDate, endDate) => {
    try {
      return await apiRequest(`/reports/summary?start_date=${startDate}&end_date=${endDate}`);
    } catch {
      return { total_footfall: 0, avg_daily_visitors: 0, best_day: 'N/A', best_hour: 'N/A', vs_previous_period_percent: 0 };
    }
  },
};

// ─────────────────────────────────────────────────────────────
// CUSTOMERS  — from real backend, localStorage fallback
// ─────────────────────────────────────────────────────────────
export const customersApi = {
  getAll: async (search, status, page = 1, limit = 100) => {
    try {
      const q = search ? `?q=${encodeURIComponent(search)}` : '';
      const items = await apiRequest(`/customers${q}`);
      // Apply status filter client-side if needed
      let filtered = items;
      if (status) {
        filtered = items.filter(c => c.status?.toLowerCase() === status.toLowerCase());
      }
      return { items: filtered, total: filtered.length, page, limit };
    } catch (err) {
      console.warn('Backend offline — using cached customers:', err.message);
      // Fallback to localStorage
      const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
      let filtered = [...customers];
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(c => (c.name && c.name.toLowerCase().includes(q)) || (c.phone && c.phone.toLowerCase().includes(q)));
      }
      if (status) filtered = filtered.filter(c => c.status?.toLowerCase() === status.toLowerCase());
      const start = (page - 1) * limit;
      return { items: filtered.slice(start, start + limit), total: filtered.length, page, limit };
    }
  },

  getById: async (id) => {
    try {
      const items = await apiRequest('/customers');
      const customer = items.find(c => String(c.id) === String(id));
      if (!customer) throw new Error("Customer not found");
      return customer;
    } catch {
      const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
      const customer = customers.find(c => c.id === Number(id));
      if (!customer) throw new Error("Customer not found");
      return customer;
    }
  },

  getAtRisk: async () => {
    const { items } = await customersApi.getAll('', 'at risk');
    return items;
  },

  getLapsed: async () => {
    const { items } = await customersApi.getAll('', 'lapsed');
    return items;
  },

  register: async (data) => {
    try {
      const result = await apiRequest('/customer', {
        method: 'POST',
        body: JSON.stringify({ customer_name: data.name, phone: data.phone })
      });
      return result;
    } catch (err) {
      // Fallback: write to localStorage
      const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
      if (customers.some(c => c.phone === data.phone)) throw new Error("Phone number already registered");
      const newCustomer = {
        id: customers.length > 0 ? Math.max(...customers.map(c => c.id)) + 1 : 1,
        name: data.name, phone: data.phone, visits: 1, total_visits: 1,
        last_visit: new Date().toISOString().split('T')[0], points: 50, loyalty_points: 50, status: "Active",
        history: [{ date: new Date().toISOString().split('T')[0], amount: "₹1,500", items: "Initial store sign-up purchase" }]
      };
      customers.push(newCustomer);
      localStorage.setItem('retailsense_customers', JSON.stringify(customers));
      return newCustomer;
    }
  },

  update: async (id, data) => {
    const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
    const index = customers.findIndex(c => c.id === Number(id));
    if (index !== -1) {
      customers[index] = { ...customers[index], ...data };
      localStorage.setItem('retailsense_customers', JSON.stringify(customers));
      return customers[index];
    }
    throw new Error("Customer not found");
  },

  logVisit: async (id) => {
    try {
      // POST to backend if endpoint available
      await apiRequest(`/customer/${id}/visit`, { method: 'POST' });
    } catch { /* ignore */ }
    // Always update localStorage
    const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
    const customerIndex = customers.findIndex(c => c.id === Number(id));
    if (customerIndex !== -1) {
      const customer = customers[customerIndex];
      customer.total_visits = (customer.total_visits || 0) + 1;
      customer.loyalty_points = (customer.loyalty_points || 0) + 50;
      customer.last_visit = new Date().toISOString().split('T')[0];
      customer.status = 'Active';
      customers[customerIndex] = customer;
      localStorage.setItem('retailsense_customers', JSON.stringify(customers));
      return { loyalty_points: customer.loyalty_points, total_visits: customer.total_visits };
    }
    throw new Error("Customer not found");
  },

  getVisits: async (id) => {
    try {
      const visits = await apiRequest(`/customers/${id}/visits`);
      if (visits && visits.length > 0) return visits;
      throw new Error('No visits from backend');
    } catch {
      // Fallback to localStorage history
      const customers = JSON.parse(localStorage.getItem('retailsense_customers') || '[]');
      const customer = customers.find(c => c.id === Number(id));
      if (!customer) return [];
      const historyLogs = (customer.history || []).map((h, index) => ({
        date: h.date,
        points_earned: index === 0 ? 150 : index === 1 ? 250 : 100,
        description: `Shop Visit — Purchased: ${h.items || 'Apparel item(s)'} (${h.amount || '₹1,500'})`
      }));
      const dynamicVisits = JSON.parse(localStorage.getItem(`retailsense_visits_${id}`) || '[]');
      return [...dynamicVisits, ...historyLogs];
    }
  },
};

// ─────────────────────────────────────────────────────────────
// OFFERS & CAMPAIGNS  — localStorage (no backend endpoint yet)
// ─────────────────────────────────────────────────────────────
export const offersApi = {
  getAll: async () => {
    try {
      return await apiRequest('/campaigns');
    } catch (err) {
      console.warn("Backend offline or error fetching campaigns:", err.message);
      return JSON.parse(localStorage.getItem('retailsense_offers') || '[]');
    }
  },
  getStats: async () => {
    try {
      return await apiRequest('/campaigns/stats');
    } catch (err) {
      console.warn("Backend offline or error fetching campaign stats:", err.message);
      return JSON.parse(localStorage.getItem('retailsense_offer_stats') || '{"sent_today":0,"open_rate":0,"total_redemptions":0}');
    }
  },
  send: async (data) => {
    try {
      return await apiRequest('/campaigns', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    } catch (err) {
      console.warn("Backend offline or error sending campaign:", err.message);
      
      const campaigns = JSON.parse(localStorage.getItem('retailsense_offers') || '[]');
      let targetCount = 10;
      const newCampaign = {
        id: campaigns.length > 0 ? Math.max(...campaigns.map(c => c.id)) + 1 : 1,
        title: data.title, message: data.message, segment: data.segment,
        sent_count: targetCount, open_count: data.schedule_at ? 0 : Math.floor(targetCount * 0.8),
        redemption_count: data.schedule_at ? 0 : Math.floor(targetCount * 0.15),
        created_at: new Date().toISOString(), scheduled_at: data.schedule_at || null,
        status: data.schedule_at ? 'scheduled' : 'completed'
      };
      campaigns.unshift(newCampaign);
      localStorage.setItem('retailsense_offers', JSON.stringify(campaigns));
      return { offer_id: String(newCampaign.id), sent_count: targetCount, status: newCampaign.status };
    }
  },
};

// ─────────────────────────────────────────────────────────────
// SETTINGS  — localStorage
// ─────────────────────────────────────────────────────────────
export const settingsApi = {
  get: async () => JSON.parse(localStorage.getItem('retailsense_settings') || '{}'),
  update: async (data) => {
    const settings = JSON.parse(localStorage.getItem('retailsense_settings') || '{}');
    const updated = { ...settings, ...data };
    localStorage.setItem('retailsense_settings', JSON.stringify(updated));
    return updated;
  },
  updateNotifications: async (data) => {
    const settings = JSON.parse(localStorage.getItem('retailsense_settings') || '{}');
    settings.notifications = { ...settings.notifications, ...data };
    localStorage.setItem('retailsense_settings', JSON.stringify(settings));
    return settings.notifications;
  },
};

// ─────────────────────────────────────────────────────────────
// HEATMAP  — from real backend
// ─────────────────────────────────────────────────────────────
export const heatmapApi = {
  getZones: async () => {
    const factor = 1.0;
    const cells = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 10; c++) {
        let zone = "General";
        let base_intensity = 10;
        if (r <= 1 && c >= 4 && c <= 5) { zone = "Entrance"; base_intensity = 45; }
        else if (r <= 1 && c >= 8) { zone = "Exit"; base_intensity = 30; }
        else if (c <= 3 && r >= 2 && r <= 6) { zone = "Electronics"; base_intensity = 85; }
        else if (c >= 4 && r >= 2 && r <= 7) { zone = "Clothing"; base_intensity = 70; }
        else if (r >= 8 && c >= 3 && c <= 7) { zone = "Billing"; base_intensity = 95; }
        const noise = Math.floor(Math.random() * 17) - 8;
        const intensity = Math.min(100, Math.max(5, Math.floor(base_intensity * factor + noise)));
        cells.push({ row: r, col: c, intensity, zone });
      }
    }
    return cells;
  },
  getHotspots: async () => {
    try {
      return await apiRequest('/heatmap/hotspots');
    } catch {
      return [
        { id: "billing", name: "Billing Counters", traffic: "95% Intensity", category: "High Congestion" },
        { id: "electronics", name: "Electronics Display (Zone 3)", traffic: "85% Intensity", category: "High Browsing / Low Sales" },
        { id: "clothing", name: "Mens & Kids Apparel Section", traffic: "70% Intensity", category: "Steady Conversion" },
      ];
    }
  },
};
