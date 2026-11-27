import { useState, useEffect, useRef } from 'react';
import {
  isNotificationSupported,
  requestNotificationPermission,
  triggerBusNotification,
  playBusChime,
} from '../utils/notifications';

export default function BusApproachingAlert({
  routeId,
  selectedStop,
  distKm,
  etaMin,
  isSharing,
  driverName,
  speedKmh,
}) {
  const [permission, setPermission] = useState(
    isNotificationSupported() ? Notification.permission : 'unsupported'
  );
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [thresholdKm, setThresholdKm] = useState(1.5);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [testStatus, setTestStatus] = useState('');
  const lastAlertTimeRef = useRef(0);

  // Sync permission state
  useEffect(() => {
    if (isNotificationSupported()) {
      setPermission(Notification.permission);
    }
  }, []);

  // Reset alert trigger when user changes stop or route
  useEffect(() => {
    setHasTriggered(false);
    lastAlertTimeRef.current = 0;
  }, [routeId, selectedStop?.stop_id]);

  // Evaluate approaching proximity whenever distance updates
  useEffect(() => {
    if (!alertEnabled || !isSharing || !distKm || !selectedStop) return;

    const numericDist = parseFloat(distKm);
    const now = Date.now();

    // Trigger if bus is inside threshold and hasn't triggered recently (5 min cooldown)
    if (numericDist <= thresholdKm) {
      if (!hasTriggered && now - lastAlertTimeRef.current > 5 * 60 * 1000) {
        lastAlertTimeRef.current = now;
        setHasTriggered(true);

        const title = `🚌 RIT Bus Approaching!`;
        const body = `Route ${routeId} is only ${distKm} km away (~${etaMin || 2} mins) from ${selectedStop.name}! Please reach the boarding point.`;

        triggerBusNotification(title, {
          body,
          tag: `bus-approaching-${routeId}`,
          data: { routeId, stopName: selectedStop.name },
        });
      }
    } else if (numericDist > thresholdKm + 1.0) {
      setHasTriggered(false);
    }
  }, [distKm, etaMin, alertEnabled, isSharing, thresholdKm, routeId, selectedStop, hasTriggered]);

  const handleEnablePermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      playBusChime();
      triggerBusNotification('🔔 RIT Approaching Alerts Activated!', {
        body: `You will now receive automatic chime and notifications when your bus approaches ${selectedStop?.name || 'your stop'}.`,
      });
      setAlertEnabled(true);
    }
  };

  const handleTestAlert = async () => {
    setTestStatus('Testing alert...');
    playBusChime();
    if (permission !== 'granted') {
      await handleEnablePermission();
    } else {
      triggerBusNotification('🔊 Test Alert: Bus Approaching!', {
        body: `This is a preview notification. Route ${routeId || 'Bus'} is ~1.2 km away from ${selectedStop?.name || 'your stop'}!`,
      });
    }
    setTimeout(() => setTestStatus(''), 2500);
  };

  const isApproaching = distKm && parseFloat(distKm) <= thresholdKm && isSharing;

  return (
    <div className="w-full mb-3">
      {/* Approaching Alert Banner (Active when bus is close!) */}
      {isApproaching && (
        <div className="mb-3 p-4 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-sky-500 text-white shadow-lg shadow-blue-500/20 animate-pulse">
          <div className="flex items-center gap-3.5">
            <span className="text-3xl animate-bounce">🚨</span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-white text-blue-700 font-display">
                  BUS APPROACHING
                </span>
                <span className="text-xs font-bold text-blue-100">
                  {distKm} km away • ~{etaMin || 2} mins {speedKmh != null ? `• ${speedKmh} km/h` : ''}
                </span>
              </div>
              <h4 className="text-sm font-extrabold text-white mt-1 font-display">
                Route {routeId} is arriving at {selectedStop?.name}!
              </h4>
              <p className="text-xs text-blue-100 mt-0.5">
                Operator: {driverName || 'RIT Crew'}. Please proceed to your boarding stop now.
              </p>
            </div>
            <button
              onClick={handleTestAlert}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-black text-xs shadow-md transition-all active:scale-95 whitespace-nowrap"
            >
              🔊 Ring Bell
            </button>
          </div>
        </div>
      )}

      {/* Control Card - Minimalist White & Blue */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${
            alertEnabled && permission === 'granted'
              ? 'bg-blue-50 text-blue-600 border border-blue-200'
              : 'bg-slate-100 text-slate-400'
          }`}>
            🔔
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 font-display">Bus Approaching Alert</span>
              {permission === 'granted' ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Tap to Enable
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              {permission === 'granted'
                ? `Rings phone & alerts when bus is within ${thresholdKm} km of your stop`
                : 'Turn on notification access to receive arrival alerts on your phone'}
            </p>
          </div>
        </div>

        {/* Distance Selector & Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {permission === 'granted' ? (
            <>
              {/* Proximity selector */}
              <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-500 px-2 font-display">Alert at:</span>
                {[1.0, 1.5, 2.5].map((dist) => (
                  <button
                    key={dist}
                    onClick={() => setThresholdKm(dist)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      thresholdKm === dist
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {dist} km
                  </button>
                ))}
              </div>

              {/* Test Button */}
              <button
                onClick={handleTestAlert}
                title="Preview the chime sound and notification"
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs transition-all active:scale-95 flex items-center gap-1.5"
              >
                <span>🔊</span>
                <span>{testStatus || 'Test Sound'}</span>
              </button>
            </>
          ) : (
            <button
              onClick={handleEnablePermission}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center gap-1.5"
            >
              <span>🔔</span>
              <span>Allow Phone Alerts</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
