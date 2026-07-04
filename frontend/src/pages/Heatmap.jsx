import React, { useState, useEffect } from 'react';
import { Map, HelpCircle, AlertCircle, RefreshCw, ShoppingCart, Tag } from 'lucide-react';
import { heatmapApi } from '../utils/api';

export default function Heatmap() {
  const [hoveredCell, setHoveredCell] = useState(null);
  const [selectedZone, setSelectedZone] = useState('All');
  const [gridData, setGridData] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const zones = ['All', 'Entrance', 'Electronics', 'Clothing', 'Billing', 'Exit'];

  const fetchData = async () => {
    try {
      const zData = await heatmapApi.getZones();
      const hData = await heatmapApi.getHotspots();
      setGridData(zData || []);
      setHotspots(hData || []);
      setError(null);
    } catch (err) {
      console.error("Failed to load heatmap data:", err);
      setError(err.message || "Failed to load heatmap data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll every 10 seconds for real-time updates
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Filter cells based on selected zone tab
  const filteredGrid = gridData.map((cell) => {
    const isSelected = selectedZone === 'All' || cell.zone === selectedZone;
    return { ...cell, isDimmed: !isSelected };
  });

  // Get color class for cell based on intensity
  const getCellColor = (intensity, isDimmed) => {
    if (isDimmed) return 'bg-slate-900/10 border-slate-950/20';

    if (intensity >= 80) {
      return 'bg-red-500/80 hover:bg-red-500 border-red-500/40 shadow-sm shadow-red-500/20';
    } else if (intensity >= 50) {
      return 'bg-amber-500/60 hover:bg-amber-500/80 border-amber-500/30 shadow-sm shadow-amber-500/10';
    } else if (intensity >= 30) {
      return 'bg-blue-600/40 hover:bg-blue-600/60 border-blue-500/30';
    } else {
      return 'bg-slate-900/40 hover:bg-slate-800/60 border-slate-800/40';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Store Zone Heatmap</h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time footfall intensity distribution map across the store floor grid.
          </p>
        </div>
        
        {/* Zone Filters */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/60 p-1 border border-slate-800 rounded-xl">
          {zones.map((z) => (
            <button
              key={z}
              onClick={() => setSelectedZone(z)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedZone === z 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {z}
            </button>
          ))}
        </div>
      </div>

      {/* Grid vs Hotspots List Column */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
        
        {/* Floor Plan Heatmap Grid (60%) */}
        <div className="lg:col-span-6 glass-card rounded-2xl p-5 md:p-6 border border-slate-800">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Map className="w-4.5 h-4.5 text-blue-400" />
              10x10 Store Grid Matrix
            </h3>
            
            {/* Legend */}
            <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-red-500/80 block"></span>
                <span className="text-slate-400">High</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-amber-500/60 block"></span>
                <span className="text-slate-400">Medium</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-blue-600/40 block"></span>
                <span className="text-slate-400">Low</span>
              </div>
            </div>
          </div>

          {/* Actual 10x10 Grid representation */}
          <div className="relative aspect-square w-full max-w-[480px] mx-auto bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
            {loading && gridData.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-xs font-semibold">
                Loading heatmap grid...
              </div>
            ) : error ? (
              <div className="absolute inset-0 flex items-center justify-center text-red-400 text-xs font-semibold px-4 text-center">
                Error loading heatmap: {error}
              </div>
            ) : (
              <div className="grid grid-cols-10 gap-1.5 h-full w-full">
                {filteredGrid.map((cell, idx) => (
                  <div
                    key={idx}
                    className={`w-full h-full border rounded-md cursor-pointer transition-all duration-150 ${getCellColor(cell.intensity, cell.isDimmed)}`}
                    onMouseEnter={() => setHoveredCell(cell)}
                    onMouseLeave={() => setHoveredCell(null)}
                  ></div>
                ))}
              </div>
            )}

            {/* Hover Tooltip Overlay inside grid box */}
            {hoveredCell && (
              <div className="absolute bottom-6 left-6 right-6 bg-slate-900 border border-blue-500/30 rounded-xl p-3 shadow-2xl animate-in fade-in duration-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-blue-400 uppercase tracking-widest font-bold">Zone Location</span>
                  <div className="text-sm font-extrabold text-white mt-0.5">{hoveredCell.zone}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Traffic Intensity</span>
                  <div className="text-sm font-extrabold text-emerald-400 mt-0.5">{hoveredCell.intensity}%</div>
                </div>
              </div>
            )}
          </div>

          {/* Grid Layout Anchor labels */}
          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs font-semibold text-slate-400 select-none">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500/20 border border-blue-500/60"></span>Entrance (Top Center)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500/20 border border-amber-500/60"></span>Electronics (Left Center)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500/20 border border-emerald-500/60"></span>Clothing (Right Center)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500/20 border border-red-500/60"></span>Billing (Bottom Center)</span>
          </div>
        </div>

        {/* Top 3 Hotspots List (40%) */}
        <div className="lg:col-span-4 glass-card rounded-2xl p-5 md:p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-2">Store Traffic Hotspots</h3>
            <p className="text-xs text-slate-400">Sections showing highest footfall dwell-time concentrations today.</p>
          </div>

          <div className="space-y-4 py-4 my-2">
            {loading && hotspots.length === 0 ? (
              <div className="text-center text-slate-400 text-xs py-8">
                Loading hotspots...
              </div>
            ) : (
              hotspots.map((spot) => (
                <div 
                  key={spot.id} 
                  className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-slate-700/80 transition-colors select-none"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-sm font-bold text-white">{spot.name}</h4>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">{spot.category}</span>
                    </div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-lg border font-extrabold ${spot.color}`}>
                      {spot.traffic}
                    </span>
                  </div>
                  
                  {/* Specific hotspot recommendations */}
                  {spot.id === 'electronics' && (
                    <div className="mt-3.5 pt-3 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-amber-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>Requires attention: low conversion rate</span>
                    </div>
                  )}
                  {spot.id === 'billing' && (
                    <div className="mt-3.5 pt-3 border-t border-slate-800/60 flex items-center gap-2 text-[11px] text-emerald-400">
                      <RefreshCw className="w-4 h-4 flex-shrink-0 animate-spin-slow" />
                      <span>Dynamic alert based on live checkout cues</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-3.5 bg-blue-950/15 border border-blue-900/20 rounded-xl text-center">
            <span className="text-[11px] text-slate-300 font-medium">
              Data refreshes dynamically every 5 minutes from camera frames.
            </span>
          </div>
        </div>

      </div>

      {/* Bottom Layout Insight Card */}
      <div className="glass-card rounded-2xl p-5 md:p-6 border border-slate-800 bg-gradient-to-r from-blue-950/20 to-slate-900/40 relative overflow-hidden select-none">
        <div className="absolute top-0 left-0 bottom-0 w-[4px] bg-blue-500"></div>
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/15 mt-0.5">
            <AlertCircle className="w-5.5 h-5.5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">AI Shelf Placement Insight</h4>
            <p className="text-sm font-semibold text-slate-200 mt-1 leading-relaxed">
              "Zone 3 (Electronics) gets attention but low purchase — consider repositioning or adding offer signage."
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <button className="flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 border border-blue-500/20 hover:border-blue-500/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer">
                <Tag className="w-3.5 h-3.5" />
                Assign Store Offer Sign
              </button>
              <button className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-900 px-3 py-1.5 rounded-xl transition-all cursor-pointer">
                <ShoppingCart className="w-3.5 h-3.5" />
                View Zone Purchase Logs
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
