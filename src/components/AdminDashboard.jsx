import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { ref, onValue, set } from 'firebase/database';
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { rtdb, db } from '../firebase';
import L from 'leaflet';

const liveBusIcon = L.divIcon({
  className: 'pulse-marker-green',
  html: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const breakdownBusIcon = L.divIcon({
  className: 'pulse-marker-red',
  html: '',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const campusIcon = L.divIcon({
  className: '',
  html: `<div style="background:#1D4ED8;width:28px;height:28px;border-radius:8px;border:2px solid #FFF;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;color:#FFF;box-shadow:0 2px 8px rgba(29,78,216,0.4);">RIT</div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export default function AdminDashboard() {
  const [buses, setBuses] = useState({});
  const [lostItems, setLostItems] = useState([]);

  useEffect(() => {
    const unsub = onValue(ref(rtdb, 'live_buses'), (snap) => setBuses(snap.val() || {}));
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'lost_items'), (snap) => {
      setLostItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, []);

  const activeBuses = Object.entries(buses).filter(([, b]) => b.is_sharing);

  const endBusJourney = async (routeId) => {
    const confirmEnd = window.confirm(`Are you sure you want to forcibly END the active journey for Route ${routeId}?`);
    if (!confirmEnd) return;

    try {
      await set(ref(rtdb, `live_buses/${routeId}`), {
        is_sharing: false,
        status: 'ENDED',
        speed_kmh: 0,
        updated_at: Date.now(),
      });
    } catch (err) {
      console.error('Error ending journey:', err);
      alert('Error ending journey: ' + err.message);
    }
  };

  const updateLostStatus = async (id, newStatus) => {
    await updateDoc(doc(db, 'lost_items', id), { status: newStatus });
  };

  const deleteLostItem = async (id, studentName) => {
    const confirmDelete = window.confirm(`Are you sure you want to remove the lost property report for "${studentName}"?`);
    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, 'lost_items', id));
    } catch (err) {
      console.error('Error deleting report:', err);
      alert('Error deleting report: ' + err.message);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full bg-[#F8FAFC]">
      {/* Fleet Command Map */}
      <div className="flex-1 w-full relative" style={{ minHeight: '500px' }}>
        <MapContainer center={[13.0382, 80.0454]} zoom={11} scrollWheelZoom className="h-full w-full z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Marker position={[13.0382, 80.0454]} icon={campusIcon}>
            <Popup>
              <strong>🏫 Rajalakshmi Institute of Technology</strong><br />
              Transit Control Headquarters
            </Popup>
          </Marker>

          {activeBuses.map(([routeId, b]) => (
            <Marker
              key={routeId}
              position={[b.lat, b.lng]}
              icon={b.status === 'BREAKDOWN' ? breakdownBusIcon : liveBusIcon}
            >
              <Popup>
                <div className="text-slate-900 text-xs min-w-[190px]">
                  <strong>🚍 Route {routeId}</strong><br />
                  Operator: {b.driver_name} ({b.operated_by})<br />
                  ⚡ <strong>Speed:</strong> {b.speed_kmh != null ? b.speed_kmh : 0} km/h<br />
                  Phone: <a href={`tel:${b.contact_phone}`} style={{ color: '#2563EB', fontWeight: 'bold' }}>{b.contact_phone}</a><br />
                  Status: <strong>{b.status}</strong><br />
                  <button
                    onClick={() => endBusJourney(routeId)}
                    className="mt-2.5 w-full py-1 px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs border border-red-200 transition-all cursor-pointer"
                  >
                    ⏹ End Journey
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Control Console Sidebar - Minimalist White & Blue */}
      <div className="lg:w-[480px] overflow-auto bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col shadow-sm">
        {/* Fleet Status Section */}
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 font-display">
                Command Overview
              </span>
              <h3 className="text-lg font-black text-slate-900 font-display">
                Active Fleet Radar & Speedometer
              </h3>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {activeBuses.length} Live Units
            </span>
          </div>

          {activeBuses.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-400 text-xs">
              No active buses broadcasting live location right now.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-auto pr-1">
              {activeBuses.map(([routeId, b]) => {
                const speed = b.speed_kmh != null ? b.speed_kmh : 0;
                const isOverspeed = speed > 55;
                return (
                  <div key={routeId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 text-sm flex items-center gap-2 font-display flex-wrap">
                        <span>Route {routeId}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black ${
                          b.status === 'RUNNING'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-red-100 text-red-700 border border-red-200'
                        }`}>
                          {b.status}
                        </span>
                        {/* Speedometer badge */}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isOverspeed
                            ? 'bg-red-500 text-white animate-pulse'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          ⚡ {speed} km/h
                        </span>
                      </div>
                      <div className="text-slate-500 mt-1 truncate">
                        {b.driver_name} • {b.operated_by}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`tel:${b.contact_phone}`}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 shadow-sm"
                      >
                        📞 Call
                      </a>
                      <button
                        onClick={() => endBusJourney(routeId)}
                        title="Forcibly end this bus journey"
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold border border-red-200 shadow-sm transition-all active:scale-95 cursor-pointer"
                      >
                        ⏹ End
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Lost & Found Management */}
        <div className="p-5 flex-1">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 font-display">
                Cloud Firestore Stream
              </span>
              <h3 className="text-lg font-black text-slate-900 font-display">
                Lost & Found Records
              </h3>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
              {lostItems.length} Reports
            </span>
          </div>

          {lostItems.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center text-slate-400 text-xs">
              No lost property reports submitted yet.
            </div>
          ) : (
            <div className="space-y-3">
              {lostItems.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-slate-50 text-xs space-y-2 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm font-display">{item.studentName}</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        item.status === 'OPEN'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : item.status === 'FOUND'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {item.status}
                      </span>
                      {/* Remove Button near Lost & Found Record */}
                      <button
                        onClick={() => deleteLostItem(item.id, item.studentName)}
                        title="Remove this report from records"
                        className="px-2 py-0.5 rounded text-[11px] font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                      >
                        <span>🗑️</span>
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-slate-600 text-xs">
                    <strong>Item:</strong> {item.itemDesc}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                    <span>Route: <strong>{item.routeNumber}</strong></span>
                    {item.contactPhone && (
                      <a href={`tel:${item.contactPhone}`} className="text-blue-600 font-bold hover:underline">
                        📞 +91 {item.contactPhone}
                      </a>
                    )}
                    <span>Date: {item.date}</span>
                  </div>

                  <div className="flex gap-2 pt-1">
                    {item.status === 'OPEN' && (
                      <button
                        onClick={() => updateLostStatus(item.id, 'FOUND')}
                        className="flex-1 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold transition-all cursor-pointer"
                      >
                        Mark as Found
                      </button>
                    )}
                    {item.status === 'FOUND' && (
                      <button
                        onClick={() => updateLostStatus(item.id, 'RETURNED')}
                        className="flex-1 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold transition-all cursor-pointer"
                      >
                        Mark as Handed Over
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
