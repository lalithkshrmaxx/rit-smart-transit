import { useState, useRef, useCallback, useEffect } from 'react';
import { ref, set, onDisconnect } from 'firebase/database';
import { Link } from 'react-router-dom';
import { rtdb } from '../firebase';
import routeData from '../data/ritRoutes.json';

const STORAGE_KEY_PROFILE = 'rit_driver_profile_v1';
const STORAGE_KEY_SESSION = 'rit_driver_session_v1';

function haversineDist(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function DriverPortal() {
  // Read saved profile from localStorage if available
  const savedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_PROFILE) || '{}');
    } catch {
      return {};
    }
  })();

  const savedSession = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_SESSION) || '{}');
    } catch {
      return {};
    }
  })();

  const [name, setName] = useState(savedProfile.name || '');
  const [role, setRole] = useState(savedProfile.role || 'Driver');
  const [route, setRoute] = useState(savedProfile.route || '');
  const [phone, setPhone] = useState(savedProfile.phone || '');
  const [sharing, setSharing] = useState(Boolean(savedSession.isActive));
  const [status, setStatus] = useState(savedSession.status || 'RUNNING');
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [maxSpeed, setMaxSpeed] = useState(0);
  const [geoNotice, setGeoNotice] = useState(null);
  const [lastCoords, setLastCoords] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(!savedProfile.name || !savedProfile.route);

  const watchId = useRef(null);
  const intervalId = useRef(null);
  const latestPos = useRef(null);
  const prevCoordRef = useRef(null);
  const prevTimeRef = useRef(null);

  const busRef = useCallback(() => ref(rtdb, `live_buses/${route}`), [route]);

  // Compute speed from GPS coords or coordinate delta
  const computeSpeedKmh = useCallback((coords) => {
    let speed = 0;
    if (coords.speed != null && coords.speed >= 0) {
      speed = Math.round(coords.speed * 3.6);
    } else if (prevCoordRef.current && prevTimeRef.current) {
      const now = Date.now();
      const timeDiffHrs = (now - prevTimeRef.current) / (1000 * 60 * 60);
      if (timeDiffHrs > 0.0001) {
        const dist = haversineDist(
          prevCoordRef.current.latitude,
          prevCoordRef.current.longitude,
          coords.latitude,
          coords.longitude
        );
        const calculated = Math.round(dist / timeDiffHrs);
        if (calculated >= 0 && calculated <= 120) {
          speed = calculated;
        }
      }
    }
    prevCoordRef.current = { latitude: coords.latitude, longitude: coords.longitude };
    prevTimeRef.current = Date.now();

    setCurrentSpeed(speed);
    setMaxSpeed((prev) => Math.max(prev, speed));
    return speed;
  }, []);

  const sendCoords = useCallback((coords) => {
    if (!route) return;
    const speed = computeSpeedKmh(coords);

    set(busRef(), {
      lat: coords.latitude,
      lng: coords.longitude,
      speed_kmh: speed,
      driver_name: name,
      operated_by: role,
      contact_phone: phone,
      route_id: route,
      status,
      is_sharing: true,
      updated_at: Date.now(),
    }).catch((err) => {
      console.error('Firebase write error:', err);
      setGeoNotice('Firebase write error: ' + err.message);
    });
  }, [busRef, computeSpeedKmh, name, phone, role, route, status]);

  const pushLocation = useCallback(() => {
    if (latestPos.current) {
      sendCoords(latestPos.current.coords);
    }
  }, [sendCoords]);

  const handlePhoneChange = (e) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
  };

  // Start Sharing & Persist in LocalStorage
  const startSharing = useCallback(() => {
    if (!name.trim()) {
      alert('Please enter your full name.');
      return;
    }
    if (!route) {
      alert('Please select your assigned RIT Route.');
      return;
    }
    if (phone.length !== 10) {
      alert('Mobile number must be strictly 10 digits.');
      return;
    }

    // Save Profile permanently to device
    localStorage.setItem(
      STORAGE_KEY_PROFILE,
      JSON.stringify({ name: name.trim(), role, route, phone })
    );

    // Save Active Session flag so navigation/refresh does not reset
    localStorage.setItem(
      STORAGE_KEY_SESSION,
      JSON.stringify({ isActive: true, route, status: 'RUNNING', startedAt: Date.now() })
    );

    setIsEditingProfile(false);
    setGeoNotice(null);

    const matchedRoute = routeData.routes.find((r) => r.route_id === route);
    const fallbackCoords = matchedRoute?.stops[0]
      ? { latitude: matchedRoute.stops[0].lat, longitude: matchedRoute.stops[0].lng }
      : { latitude: 13.0382, longitude: 80.0454 };

    latestPos.current = { coords: fallbackCoords };
    setLastCoords(fallbackCoords);
    setSharing(true);
    setStatus('RUNNING');
    setCurrentSpeed(0);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          latestPos.current = pos;
          setLastCoords(pos.coords);
          sendCoords(pos.coords);
        },
        (err) => {
          console.warn('Initial GPS warning:', err.message);
          setGeoNotice(`GPS: ${err.message}. Using route scheduled start coordinate.`);
          sendCoords(fallbackCoords);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );

      watchId.current = navigator.geolocation.watchPosition(
        (pos) => {
          latestPos.current = pos;
          setLastCoords(pos.coords);
          sendCoords(pos.coords);
        },
        (err) => {
          console.warn('GPS tracking warning:', err.message);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      setGeoNotice('Geolocation not supported. Using route scheduled start point.');
      sendCoords(fallbackCoords);
    }

    if (intervalId.current) clearInterval(intervalId.current);
    intervalId.current = setInterval(() => pushLocation(), 4000);

    try {
      onDisconnect(busRef()).update({ is_sharing: false, status: 'OFFLINE' });
    } catch (e) {
      console.warn('onDisconnect error:', e);
    }
  }, [name, route, phone, role, sendCoords, pushLocation, busRef]);

  // Auto-resume active session if user navigated away and returned!
  useEffect(() => {
    if (savedSession.isActive && name && route && phone.length === 10) {
      startSharing();
    }
    return () => {
      if (watchId.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId.current);
      }
      if (intervalId.current) clearInterval(intervalId.current);
    };
  }, []); // Run on mount

  const stopSharing = () => {
    const confirmStop = window.confirm('Are you sure you want to end this journey? Live tracking for students will stop.');
    if (!confirmStop) return;

    if (watchId.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId.current);
    }
    if (intervalId.current) clearInterval(intervalId.current);

    set(busRef(), { is_sharing: false, status: 'ENDED', speed_kmh: 0, updated_at: Date.now() });
    
    // Clear the active session flag, but KEEP the profile for tomorrow!
    localStorage.removeItem(STORAGE_KEY_SESSION);

    setSharing(false);
    setCurrentSpeed(0);
    latestPos.current = null;
    setStatus('ENDED');
  };

  const reportBreakdown = () => {
    setStatus('BREAKDOWN');
    if (latestPos.current) {
      set(busRef(), {
        lat: latestPos.current.coords.latitude,
        lng: latestPos.current.coords.longitude,
        speed_kmh: 0,
        driver_name: name,
        operated_by: role,
        contact_phone: phone,
        route_id: route,
        status: 'BREAKDOWN',
        is_sharing: true,
        updated_at: Date.now(),
      });
    }
  };

  const matchedRoute = routeData.routes.find((r) => r.route_id === route);

  return (
    <div className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center bg-[#F8FAFC]">
      <div className="w-full max-w-xl bg-white rounded-3xl p-6 md:p-8 shadow-md border border-slate-200">
        
        {/* Header with Navigation Link */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
                Driver Telemetry Console
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                ✓ Auto-Saved Device
              </span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 font-display mt-2">
              {sharing ? `Bus ${route} — Active Shift` : 'Driver & In-Charge Setup'}
            </h2>
          </div>
          <Link
            to="/"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-all border border-slate-200"
          >
            <span>←</span> Switch Portal
          </Link>
        </div>

        {/* Speedometer Gauge (When actively broadcasting) */}
        {sharing && (
          <div className="mb-6 p-5 rounded-2xl bg-gradient-to-b from-blue-50/80 to-white border border-blue-200/80 shadow-sm text-center">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-800">
              Real-Time Speedometer
            </span>
            <div className="flex items-baseline justify-center gap-2 mt-2">
              <span
                className={`text-6xl font-black font-display tracking-tight ${
                  currentSpeed > 55 ? 'text-red-600' : currentSpeed > 40 ? 'text-amber-600' : 'text-blue-600'
                }`}
              >
                {currentSpeed}
              </span>
              <span className="text-sm font-bold text-slate-500 uppercase">km/h</span>
            </div>

            {/* Speedometer Gauge Bar */}
            <div className="w-full max-w-xs mx-auto mt-3 h-2.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  currentSpeed > 55 ? 'bg-red-500' : currentSpeed > 40 ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ width: `${Math.min(100, (currentSpeed / 80) * 100)}%` }}
              ></div>
            </div>

            <div className="flex items-center justify-between max-w-xs mx-auto mt-2 text-[10px] font-bold text-slate-400">
              <span>0 km/h</span>
              <span className={currentSpeed > 55 ? 'text-red-600 font-extrabold' : 'text-slate-500'}>
                {currentSpeed > 55
                  ? '⚠️ SPEED LIMIT EXCEEDED (> 55)'
                  : currentSpeed > 0
                  ? 'CRUISING'
                  : 'IDLE / STOPPED'}
              </span>
              <span>Max: {maxSpeed} km/h</span>
            </div>
          </div>
        )}

        {/* Saved Driver Profile Card (When profile already exists) */}
        {!isEditingProfile && !sharing && (
          <div className="mb-6 p-5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Saved Driver Profile
              </span>
              <button
                onClick={() => setIsEditingProfile(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 underline"
              >
                Edit / Switch Route
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Operator</span>
                <span className="font-bold text-slate-800 text-sm">{name}</span> ({role})
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned Route</span>
                <span className="font-bold text-blue-700 text-sm">{route}</span> — {matchedRoute?.name}
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Emergency Phone</span>
                  <span className="font-semibold text-slate-700 font-mono">+91 {phone}</span>
                </div>
                <span className="text-[11px] text-emerald-600 font-bold bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">
                  Ready to stream
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Profile Inputs (When editing or first time) */}
        {(isEditingProfile || !name || !route) && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Operator Full Name
              </label>
              <input
                placeholder="e.g. Mr. K. Selvam"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={sharing}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Operational Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['Driver', 'RIT Student Bus In-Charge'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setRole(r)}
                    disabled={sharing}
                    className={`py-3 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                      role === r
                        ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {r === 'Driver' ? '👔 Regular Driver' : '🎓 Student In-Charge'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Assigned RIT Route
              </label>
              <select
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                disabled={sharing}
                className="w-full glass-input rounded-xl px-4 py-3 text-sm font-medium cursor-pointer"
              >
                <option value="" className="text-slate-400">— Select Assigned Route —</option>
                {routeData.routes.map((r) => (
                  <option key={r.route_id} value={r.route_id} className="text-slate-900">
                    {r.route_id} — {r.name} ({r.start_time})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Direct Contact Mobile Number
                </label>
                <span className={`text-[11px] font-bold ${phone.length === 10 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {phone.length}/10 digits
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm font-semibold">
                  +91
                </div>
                <input
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={handlePhoneChange}
                  disabled={sharing}
                  type="tel"
                  maxLength={10}
                  className="w-full glass-input rounded-xl pl-12 pr-4 py-3 text-sm font-semibold tracking-wider font-mono"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Saved to your phone so you won't need to re-type it every morning.
              </p>
            </div>
          </div>
        )}

        {/* Telemetry Actions */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          {!sharing ? (
            <button
              onClick={startSharing}
              className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span>📍</span>
              <span>Start Journey & Stream Telemetry</span>
            </button>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-3.5 w-3.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-blue-600"></span>
                    </span>
                    <div>
                      <div className="text-sm font-bold text-blue-900 font-display">
                        BROADCASTING LIVE: Route {route}
                      </div>
                      <div className="text-xs text-slate-500">
                        Operator: <strong className="text-slate-800">{name}</strong> ({role}) • Ping every 4s
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2 py-1 rounded bg-blue-100 text-blue-800 border border-blue-300 font-bold">
                    Live
                  </span>
                </div>

                {lastCoords && (
                  <div className="mt-3 text-[11px] font-mono text-slate-600 pt-2 border-t border-blue-200/60 flex items-center justify-between">
                    <span>GPS: {lastCoords.latitude.toFixed(5)}, {lastCoords.longitude.toFixed(5)}</span>
                    <span className="font-bold text-blue-700">⚡ {currentSpeed} km/h</span>
                  </div>
                )}
              </div>

              {geoNotice && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-xl">
                  ℹ️ {geoNotice}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={reportBreakdown}
                  className="py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold uppercase tracking-wider transition-all"
                >
                  🚨 Report Delay / Breakdown
                </button>
                <button
                  onClick={stopSharing}
                  className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold uppercase tracking-wider transition-all"
                >
                  ⏹ End Journey
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
