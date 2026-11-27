import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { rtdb } from '../firebase';
import LiveMap from './LiveMap';
import AlternateBusAlert from './AlternateBusAlert';
import SupportLostItems from './SupportLostItems';
import BusApproachingAlert from './BusApproachingAlert';
import routeData from '../data/ritRoutes.json';

const tabs = [
  { id: 0, label: 'Live GPS Radar', icon: '📡' },
  { id: 1, label: 'Alternate Bus Alert', icon: '🔄' },
  { id: 2, label: 'Driver Dial & Lost Items', icon: '📞' }
];

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function StudentPortal() {
  const [tab, setTab] = useState(0);
  const [routeId, setRouteId] = useState('');
  const [stopId, setStopId] = useState('');
  const [busData, setBusData] = useState(null);

  const selectedRoute = routeData.routes.find((r) => r.route_id === routeId);
  const stops = selectedRoute ? selectedRoute.stops : [];
  const selectedStop = stops.find((s) => s.stop_id === stopId);

  // Subscribe to live GPS updates for the selected route
  useEffect(() => {
    if (!routeId) {
      setBusData(null);
      return;
    }
    const unsub = onValue(ref(rtdb, `live_buses/${routeId}`), (snap) => {
      setBusData(snap.val());
    });
    return unsub;
  }, [routeId]);

  // Compute live distance and ETA
  const distKm =
    busData?.lat && selectedStop
      ? haversine(busData.lat, busData.lng, selectedStop.lat, selectedStop.lng).toFixed(1)
      : null;

  const etaMin = distKm ? Math.max(1, Math.round((distKm / 24) * 60)) : null;

  return (
    <div className="flex flex-col h-full bg-[#F8FAFC]">
      {/* Route & Stop Selector Bar - Minimalist White & Blue */}
      <div className="bg-white border-b border-slate-200 p-4 md:px-8 shadow-sm">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-1.5 font-display">
              1. Select RIT Route ({routeData.routes.length} Official Routes Available)
            </label>
            <div className="relative">
              <select
                value={routeId}
                onChange={(e) => { setRouteId(e.target.value); setStopId(''); }}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-semibold appearance-none cursor-pointer pr-10 text-slate-800"
              >
                <option value="" className="text-slate-400">— Choose Route —</option>
                {routeData.routes.map((r) => (
                  <option key={r.route_id} value={r.route_id} className="text-slate-900">
                    {r.route_id} — {r.name} (Starts {r.start_time})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                ▼
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-1.5 font-display">
              2. Your Boarding Stop
            </label>
            <div className="relative">
              <select
                value={stopId}
                onChange={(e) => setStopId(e.target.value)}
                disabled={!routeId}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-semibold appearance-none cursor-pointer disabled:opacity-50 pr-10 text-slate-800"
              >
                <option value="" className="text-slate-400">
                  {routeId ? '— Select Your Boarding Stop —' : 'Select a route first'}
                </option>
                {stops.map((s) => (
                  <option key={s.stop_id} value={s.stop_id} className="text-slate-900">
                    {s.name} {s.time ? `(${s.time})` : ''}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                ▼
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Bus Approaching Proximity Alert & Notification Banner */}
      {routeId && (
        <div className="max-w-5xl w-full mx-auto px-4 md:px-8 pt-3">
          <BusApproachingAlert
            routeId={routeId}
            selectedStop={selectedStop}
            distKm={distKm}
            etaMin={etaMin}
            isSharing={busData?.is_sharing}
            driverName={busData?.driver_name}
            speedKmh={busData?.speed_kmh}
          />
        </div>
      )}

      {/* Modern Segmented Navigation Tabs */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-8">
        <div className="max-w-5xl mx-auto flex gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider transition-all border-b-2 font-display ${
                tab === t.id
                  ? 'text-blue-600 border-blue-600 bg-blue-50/60'
                  : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-auto relative">
        {tab === 0 && <LiveMap routeId={routeId} stopId={stopId} />}
        {tab === 1 && <AlternateBusAlert routeId={routeId} stopId={stopId} />}
        {tab === 2 && <SupportLostItems routeId={routeId} />}
      </div>
    </div>
  );
}
