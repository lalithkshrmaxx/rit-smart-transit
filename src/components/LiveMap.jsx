import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import { ref, onValue } from 'firebase/database';
import { rtdb } from '../firebase';
import routeData from '../data/ritRoutes.json';
import L from 'leaflet';

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

const customBusIcon = (isBreakdown = false) =>
  L.divIcon({
    className: isBreakdown ? 'pulse-marker-red' : 'pulse-marker-green',
    html: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

const stopIcon = L.divIcon({
  className: '',
  html: `<div style="background:#0284C7;width:12px;height:12px;border-radius:50%;border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

const campusIcon = L.divIcon({
  className: '',
  html: `<div style="background:#1D4ED8;width:26px;height:26px;border-radius:8px;border:2px solid #FFF;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:10px;color:#FFF;box-shadow:0 2px 8px rgba(29,78,216,0.4);">RIT</div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function LiveMap({ routeId, stopId }) {
  const [busData, setBusData] = useState(null);

  useEffect(() => {
    if (!routeId) return;
    const unsub = onValue(ref(rtdb, `live_buses/${routeId}`), (snap) => {
      setBusData(snap.val());
    });
    return unsub;
  }, [routeId]);

  const route = routeData.routes.find((r) => r.route_id === routeId);
  const selectedStop = route?.stops.find((s) => s.stop_id === stopId);

  const center = busData?.lat
    ? [busData.lat, busData.lng]
    : selectedStop
    ? [selectedStop.lat, selectedStop.lng]
    : [13.0382, 80.0454];

  const distKm =
    busData?.lat && selectedStop
      ? haversine(busData.lat, busData.lng, selectedStop.lat, selectedStop.lng).toFixed(1)
      : null;

  const etaMin = distKm ? Math.max(1, Math.round((distKm / 24) * 60)) : null;
  const speed = busData?.speed_kmh != null ? busData.speed_kmh : 0;

  if (!routeId) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-3xl mb-3 text-blue-600">
          🗺️
        </div>
        <p className="font-bold text-slate-700 font-display">Please pick an RIT Route from above</p>
        <p className="text-xs text-slate-400 mt-1">Satellite map will automatically track your bus in real time</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* HUD Telemetry Overlay - Minimalist White & Blue */}
      <div className="p-3 md:p-4 absolute top-2 left-2 right-2 z-10 pointer-events-none">
        <div className="max-w-2xl mx-auto bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-md flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${busData?.is_sharing ? (busData.status === 'BREAKDOWN' ? 'bg-red-400' : 'bg-blue-400') : 'bg-slate-300'}`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${busData?.is_sharing ? (busData.status === 'BREAKDOWN' ? 'bg-red-500' : 'bg-blue-600') : 'bg-slate-400'}`}></span>
            </span>
            <div>
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 font-display">
                <span>Route {routeId}</span>
                <span className="text-slate-500 font-normal">({route?.name})</span>
              </div>
              <p className="text-[11px] text-slate-500">
                {busData?.is_sharing
                  ? `Operator: ${busData.driver_name} • ${busData.operated_by}`
                  : 'Bus not currently sharing location'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Speedometer Badge */}
            {busData?.is_sharing && (
              <div className="text-center px-3 py-1 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-sm font-black text-blue-700 font-display leading-tight">
                  {speed} <span className="text-[10px] font-bold text-slate-500">km/h</span>
                </div>
                <div className="text-[9px] uppercase font-bold text-blue-900">
                  {speed > 55 ? '⚠️ High' : speed > 0 ? 'Cruising' : 'Idle'}
                </div>
              </div>
            )}

            {selectedStop && distKm && busData?.is_sharing && (
              <div className="text-right pl-3 border-l border-slate-200">
                <div className="text-base font-black text-blue-600 font-display leading-none">
                  ~{etaMin} mins
                </div>
                <div className="text-[10px] uppercase font-bold text-slate-500 mt-0.5">
                  {distKm} km away
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Leaflet Map */}
      <div className="flex-1 w-full relative" style={{ minHeight: '520px' }}>
        <MapContainer center={center} zoom={13} scrollWheelZoom className="h-full w-full z-0">
          <RecenterMap center={center} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* RIT Campus Marker */}
          <Marker position={[13.0382, 80.0454]} icon={campusIcon}>
            <Popup>
              <strong>🏫 Rajalakshmi Institute of Technology (RIT)</strong><br />
              Poonamallee, Chennai
            </Popup>
          </Marker>

          {/* Route stops */}
          {route?.stops.map((s) => (
            <Marker key={s.stop_id} position={[s.lat, s.lng]} icon={stopIcon}>
              <Popup>
                <strong>{s.name}</strong><br />
                Scheduled: {s.time || 'N/A'}<br />
                Route: {routeId}
              </Popup>
            </Marker>
          ))}

          {/* Selected Boarding Stop Area */}
          {selectedStop && (
            <Circle
              center={[selectedStop.lat, selectedStop.lng]}
              radius={280}
              pathOptions={{ color: '#2563EB', fillColor: '#3B82F6', fillOpacity: 0.2 }}
            />
          )}

          {/* Live Bus Marker */}
          {busData?.is_sharing && busData.lat && (
            <Marker
              position={[busData.lat, busData.lng]}
              icon={customBusIcon(busData.status === 'BREAKDOWN')}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>🚍 RIT Bus: {routeId}</strong><br />
                  Operator: {busData.driver_name} ({busData.operated_by})<br />
                  ⚡ <strong>Speed:</strong> {busData.speed_kmh != null ? busData.speed_kmh : 0} km/h<br />
                  Status: <span style={{ color: busData.status === 'BREAKDOWN' ? 'red' : '#2563EB', fontWeight: 'bold' }}>{busData.status}</span><br />
                  Contact: <a href={`tel:${busData.contact_phone}`} style={{ color: '#2563EB', fontWeight: 'bold' }}>{busData.contact_phone}</a>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
}
