// RetailSense AI - Hardcoded Mock Data for Ravi Fashion Store, Chennai

export const storeInfo = {
  name: "Ravi Fashion Store",
  location: "Chennai, TN",
  address: "12, Khader Nawaz Khan Road, Nungambakkam, Chennai - 600006",
  phone: "+91 44 2833 4567",
  plan: "Growth Plan",
  billingCycle: "Renews on July 10, 2026",
  cameraCount: 4,
};

// 1. Dashboard Metrics & Trends
export const todayKPIs = {
  footfall: 247,
  footfallChange: "+14.8%",
  isFootfallUp: true,
  liveVisitors: 12,
  peakHour: "6:00 PM - 7:00 PM",
  weeklyTrend: [180, 95, 210, 188, 267, 312, 290] // Mon to Sun
};

// Hourly footfall data (9:00 AM to 9:00 PM)
export const hourlyFootfall = [
  { hour: "9 AM", count: 12, isPeak: false },
  { hour: "10 AM", count: 18, isPeak: false },
  { hour: "11 AM", count: 25, isPeak: false },
  { hour: "12 PM", count: 32, isPeak: false },
  { hour: "1 PM", count: 20, isPeak: false },
  { hour: "2 PM", count: 15, isPeak: false },
  { hour: "3 PM", count: 28, isPeak: false },
  { hour: "4 PM", count: 42, isPeak: false },
  { hour: "5 PM", count: 55, isPeak: false },
  { hour: "6 PM", count: 78, isPeak: true }, // Peak hour
  { hour: "7 PM", count: 72, isPeak: false },
  { hour: "8 PM", count: 48, isPeak: false },
  { hour: "9 PM", count: 25, isPeak: false },
];

export const weeklyComparison = [
  { day: "Mon", thisWeek: 180, lastWeek: 160 },
  { day: "Tue", thisWeek: 95, lastWeek: 110 },
  { day: "Wed", thisWeek: 210, lastWeek: 190 },
  { day: "Thu", thisWeek: 188, lastWeek: 205 },
  { day: "Fri", thisWeek: 267, lastWeek: 240 },
  { day: "Sat", thisWeek: 312, lastWeek: 290 },
  { day: "Sun", thisWeek: 290, lastWeek: 300 },
];

export const footfallBreakdown = {
  entries: 268,
  exits: 256,
};

export const aiRecommendations = [
  {
    id: 1,
    insight: "Staff up at 6PM — your busiest hour",
    impact: "Reduces billing queue by 40%",
    category: "staffing"
  },
  {
    id: 2,
    insight: "Run a promotion on Tuesday — slowest day",
    impact: "Estimated footfall lift of +25%",
    category: "promotion"
  },
  {
    id: 3,
    insight: "Footfall down 20% this week — consider a flash sale",
    impact: "Clearance of seasonal items",
    category: "inventory"
  }
];

// 2. Demographics Data
export const ageDistribution = [
  { name: "18-25 (Gen Z)", value: 35, color: "#3B82F6" },
  { name: "26-35 (Millennials)", value: 30, color: "#10B981" },
  { name: "36-50 (Gen X)", value: 25, color: "#F59E0B" },
  { name: "50+ (Seniors)", value: 10, color: "#EF4444" },
];

export const genderSplit = {
  male: 58,
  female: 42,
};

// Age groups flow throughout the day (9AM to 9PM)
export const demographicsTimeline = [
  { hour: "9 AM", "18-25": 5, "26-35": 10, "36-50": 15, "50+": 20 },
  { hour: "11 AM", "18-25": 10, "26-35": 25, "36-50": 20, "50+": 15 },
  { hour: "1 PM", "18-25": 15, "26-35": 30, "36-50": 15, "50+": 8 },
  { hour: "3 PM", "18-25": 20, "26-35": 20, "36-50": 25, "50+": 10 },
  { hour: "5 PM", "18-25": 35, "26-35": 25, "36-50": 20, "50+": 5 },
  { hour: "7 PM", "18-25": 50, "26-35": 35, "36-50": 10, "50+": 3 }, // Young peak
  { hour: "9 PM", "18-25": 30, "26-35": 15, "36-50": 10, "50+": 1 },
];

// 3. Heatmap & Floor Plan
// Grid size: 10x10. Each cell is { row, col, intensity: 0-100, zoneName }
// Zones: Entrance, Electronics, Clothing, Billing, Exit
export const floorPlanGrid = Array.from({ length: 10 }, (_, r) => {
  return Array.from({ length: 10 }, (_, c) => {
    let zone = "General";
    let intensity = 10; // Blue

    // Entrance: top rows 0,1, cols 4,5
    if (r <= 1 && c >= 4 && c <= 5) {
      zone = "Entrance";
      intensity = 45; // Medium
    }
    // Exit: top rows 0,1, cols 8,9
    else if (r <= 1 && c >= 8) {
      zone = "Exit";
      intensity = 30; // Medium-Low
    }
    // Electronics: left-middle cols 0-3, rows 2-6
    else if (c <= 3 && r >= 2 && r <= 6) {
      zone = "Electronics";
      intensity = 85; // High (Red Hotspot but low sales)
    }
    // Clothing: center-right cols 4-9, rows 2-7
    else if (c >= 4 && r >= 2 && r <= 7) {
      zone = "Clothing";
      intensity = 70; // Medium-High
    }
    // Billing: bottom rows 8-9, cols 3-7
    else if (r >= 8 && c >= 3 && c <= 7) {
      zone = "Billing";
      intensity = 95; // Red Hotspot
    }
    // Default flow areas
    else {
      intensity = Math.floor(Math.random() * 25) + 10;
    }

    return { row: r, col: c, intensity, zone };
  });
}).flat();

export const heatmapHotspots = [
  { id: "billing", name: "Billing Counters", traffic: "95% Intensity", category: "High Congestion", color: "bg-red-500/20 text-red-400 border-red-500/40" },
  { id: "electronics", name: "Electronics Display (Zone 3)", traffic: "85% Intensity", category: "High Browsing / Low Sales", color: "bg-amber-500/20 text-amber-400 border-amber-500/40" },
  { id: "clothing", name: "Mens & Kids Apparel Section", traffic: "70% Intensity", category: "Steady Conversion", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" },
];

// 4. Customers database
export const customersData = [
  {
    id: 1,
    name: "Aarav Sharma",
    phone: "+91 98765 43210",
    visits: 18,
    lastVisit: "2026-06-23",
    points: 850,
    status: "Active",
    spendEstimate: "₹34,500",
    history: [
      { date: "2026-06-23", amount: "₹4,500", items: "1x Premium Leather Jacket, 2x Crewneck Tees" },
      { date: "2026-06-12", amount: "₹8,200", items: "3x Slim Fit Jeans, 1x Blazer" },
      { date: "2026-05-28", amount: "₹5,800", items: "2x Casual Shirts, 1x Chino Pants" },
      { date: "2026-05-15", amount: "₹16,000", items: "1x Designer Suit, 1x Tie Set" }
    ]
  },
  {
    id: 2,
    name: "Priya Patel",
    phone: "+91 87654 32109",
    visits: 6,
    lastVisit: "2026-05-18",
    points: 290,
    status: "At Risk",
    spendEstimate: "₹12,400",
    history: [
      { date: "2026-05-18", amount: "₹3,200", items: "2x Kurti Sets, 1x Dupatta" },
      { date: "2026-04-10", amount: "₹5,400", items: "1x Silk Saree" },
      { date: "2026-03-02", amount: "₹3,800", items: "2x Women Tops, 1x Denim Skirt" }
    ]
  },
  {
    id: 3,
    name: "Aditya Verma",
    phone: "+91 76543 21098",
    visits: 2,
    lastVisit: "2026-01-15",
    points: 80,
    status: "Lapsed",
    spendEstimate: "₹3,200",
    history: [
      { date: "2026-01-15", amount: "₹2,100", items: "1x Canvas Sneakers" },
      { date: "2025-11-20", amount: "₹1,100", items: "1x Graphic T-Shirt" }
    ]
  },
  {
    id: 4,
    name: "Divya Nair",
    phone: "+91 91234 56789",
    visits: 24,
    lastVisit: "2026-06-24",
    points: 1450,
    status: "Active",
    spendEstimate: "₹54,200",
    history: [
      { date: "2026-06-24", amount: "₹6,800", items: "1x Silk Dress, 1x Heels" },
      { date: "2026-06-15", amount: "₹9,500", items: "2x Handbags" },
      { date: "2026-05-30", amount: "₹12,000", items: "Jewelry Accessories" },
      { date: "2026-05-02", amount: "₹25,900", items: "Premium Anarkali Gown" }
    ]
  },
  {
    id: 5,
    name: "Rahul Gupta",
    phone: "+91 99887 76655",
    visits: 8,
    lastVisit: "2026-05-25",
    points: 420,
    status: "At Risk",
    spendEstimate: "₹18,500",
    history: [
      { date: "2026-05-25", amount: "₹4,200", items: "1x Smart Casual Polo, 1x Shorts" },
      { date: "2026-04-14", amount: "₹8,000", items: "1x Running Shoes, 2x Activewear Shorts" },
      { date: "2026-03-10", amount: "₹6,300", items: "1x Travel Duffel Bag" }
    ]
  },
  {
    id: 6,
    name: "Sneha Reddy",
    phone: "+91 88776 65544",
    visits: 14,
    lastVisit: "2026-06-21",
    points: 710,
    status: "Active",
    spendEstimate: "₹28,600",
    history: [
      { date: "2026-06-21", amount: "₹2,400", items: "3x Kids Cotton Tees" },
      { date: "2026-06-05", amount: "₹5,200", items: "2x Boys Denim, 1x Toys Set" },
      { date: "2026-05-12", amount: "₹11,000", items: "1x Designer Kurti" },
      { date: "2026-04-20", amount: "₹10,000", items: "Family Summer Apparel Pack" }
    ]
  },
  {
    id: 7,
    name: "Vikram Singh",
    phone: "+91 77665 54433",
    visits: 3,
    lastVisit: "2026-02-10",
    points: 150,
    status: "Lapsed",
    spendEstimate: "₹5,900",
    history: [
      { date: "2026-02-10", amount: "₹3,900", items: "1x Men's Leather Boots" },
      { date: "2025-12-05", amount: "₹2,000", items: "1x Winter Muffler & Beanie" }
    ]
  }
];

// 5. Offers & Campaigns
export const offerStats = {
  sent_today: 480,
  open_rate: 82.4,
  total_redemptions: 64,
};

export const recentCampaigns = [
  {
    id: 1,
    title: "Tuesday Midweek Special Offer",
    segment: "at_risk",
    sent_count: 125,
    open_count: 108,
    created_at: "2026-06-23T10:00:00.000Z",
    scheduled_at: null,
    status: "completed",
  },
  {
    id: 2,
    title: "Weekend Fashion Fest Announcement",
    segment: "all",
    sent_count: 340,
    open_count: 310,
    created_at: "2026-06-19T11:00:00.000Z",
    scheduled_at: null,
    status: "completed",
  },
  {
    id: 3,
    title: "GenZ Youth Peak Offer (Flat 20%)",
    segment: "active",
    sent_count: 220,
    open_count: 174,
    created_at: "2026-06-14T12:30:00.000Z",
    scheduled_at: null,
    status: "completed",
  },
  {
    id: 4,
    title: "Monsoon Flash Clearance Campaign",
    segment: "lapsed",
    sent_count: 180,
    open_count: 117,
    created_at: "2026-06-08T05:45:00.000Z",
    scheduled_at: null,
    status: "completed",
  }
];

// 6. Reports Dashboard
export const reportSummary = {
  totalFootfall: 1642,
  avgDailyVisitors: 234,
  bestDay: "Saturday (312 visitors)",
  bestHour: "6:00 PM - 7:00 PM",
  aiWeeklyInsight: "Weekend footfall grew by 12% compared to last week, driven primarily by younger demographics (18-25) visiting after 6:00 PM. However, clothing conversion was stagnant on Tuesday. Consider targeting 'At Risk' customers with Tuesday-only flash discounts on WhatsApp to offset the midweek dip."
};

// 7. Settings Page Initial Data
export const initialCameras = [
  { id: 1, name: "Main Entrance CCTV", location: "Entrance Gate", resolution: "1080p", fps: 30, status: "Active" },
  { id: 2, name: "Billing Desk Camera", location: "Cash Counter", resolution: "1080p", fps: 24, status: "Active" },
  { id: 3, name: "Electronics Display Cam", location: "Zone 3 Electronics", resolution: "720p", fps: 15, status: "Active" },
  { id: 4, name: "Apparel Showcase Cam", location: "Clothing Racks", resolution: "1080p", fps: 30, status: "Active" },
];
