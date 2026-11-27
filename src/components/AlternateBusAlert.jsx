import { useEffect, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import { rtdb } from '../firebase';
import routeData from '../data/ritRoutes.json';

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function AlternateBusAlert({ routeId, stopId }) {
  const [allBuses, setAllBuses] = useState({});

  useEffect(() => {
    const unsub = onValue(ref(rtdb, 'live_buses'), (snap) => {
      setAllBuses(snap.val() || {});
    });
    return unsub;
  }, []);

  if (!routeId || !stopId) {
    return (
      <div className="flex flex-col items-center justify-center h-80 text-slate-500 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-3xl mb-3 text-blue-600">
          🔄
        </div>
        <p className="font-bold text-slate-700 font-display">Select your route and boarding stop first</p>
        <p className="text-xs text-slate-400 mt-1 max-w-sm">
          We will analyze all other buses traveling through the same stop to find faster alternates.
        </p>
      </div>
    );
  }

  const myRoute = routeData.routes.find((r) => r.route_id === routeId);
  const myStop = myRoute?.stops.find((s) => s.stop_id === stopId);
  if (!myStop) return null;

  // Search for any other route in RIT that stops at this exact same stop_id
  const otherRoutes = routeData.routes.filter(
    (r) => r.route_id !== routeId && r.stops.some((s) => s.stop_id === stopId),
  );

  const primaryBus = allBuses[routeId];
  const primaryDist =
    primaryBus?.is_sharing && primaryBus.lat
      ? haversine(primaryBus.lat, primaryBus.lng, myStop.lat, myStop.lng)
      : Infinity;
  const primaryBroken = primaryBus?.status === 'BREAKDOWN';

  const alternates = otherRoutes
    .map((r) => {
      const bus = allBuses[r.route_id];
      if (!bus?.is_sharing || !bus.lat) return null;
      const dist = haversine(bus.lat, bus.lng, myStop.lat, myStop.lng);
      return { route: r, bus, dist };
    })
    .filter(Boolean)
    .filter((a) => a.dist < primaryDist || primaryBroken)
    .sort((a, b) => a.dist - b.dist);

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-5">
      <div>
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 font-display">
          Smart Corridor Discovery
        </span>
        <h3 className="text-2xl font-black text-slate-900 font-display mt-1">
          Dynamic Alternate Bus Matcher
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Active stop: <span className="text-blue-700 font-semibold">{myStop.name}</span>
        </p>
      </div>

      {primaryBroken && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3">
          <span className="text-2xl">🚨</span>
          <div>
            <div className="font-bold text-red-700 text-sm font-display">Primary Bus Delay / Breakdown Reported</div>
            <div className="text-xs text-red-600 mt-0.5">
              Route {routeId} reported a delay or mechanical issue. Please board one of the verified alternate routes below.
            </div>
          </div>
        </div>
      )}

      {alternates.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 shadow-sm">
          <div className="text-3xl mb-2">🚍</div>
          <h4 className="text-sm font-bold text-slate-800 font-display">No Closer Alternate Buses at this Moment</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            Your primary bus ({routeId}) is either on time or currently the nearest bus arriving at {myStop.name}.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {alternates.map((a) => (
            <div
              key={a.route.route_id}
              className="bg-white rounded-2xl p-5 border border-blue-200 hover:border-blue-400 transition-all shadow-sm hover:shadow-md"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-50 text-blue-700 border border-blue-200 font-display">
                  ⚡ Alternate Bus: Route {a.route.route_id}
                </span>
                <span className="text-base font-black text-blue-600 font-display">
                  {a.dist.toFixed(1)} km away
                </span>
              </div>

              <h4 className="text-base font-bold text-slate-900 mb-1 font-display">
                {a.route.name}
              </h4>
              <p className="text-xs text-slate-600">
                This bus also services <strong>{myStop.name}</strong> and is currently closer than your scheduled bus. You are permitted to board this vehicle.
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Driver: {a.bus.driver_name} ({a.bus.operated_by})</span>
                <a
                  href={`tel:${a.bus.contact_phone}`}
                  className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold border border-blue-200"
                >
                  📞 Contact
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
