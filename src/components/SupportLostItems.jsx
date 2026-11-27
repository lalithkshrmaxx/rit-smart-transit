import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { rtdb, db } from '../firebase';

export default function SupportLostItems({ routeId }) {
  const [busData, setBusData] = useState(null);
  const [form, setForm] = useState({
    studentName: '',
    contactPhone: '',
    routeNumber: routeId || '',
    itemDesc: '',
    date: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!routeId) return;
    const unsub = onValue(ref(rtdb, `live_buses/${routeId}`), (snap) => setBusData(snap.val()));
    return unsub;
  }, [routeId]);

  const handlePhoneChange = (e) => {
    // Strictly restrict to digits and max 10 digits
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setForm({ ...form, contactPhone: cleaned });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.routeNumber.trim() || !form.itemDesc.trim() || !form.date) {
      alert('Please fill all required fields');
      return;
    }
    if (form.contactPhone.length !== 10) {
      alert('Student contact number must be strictly 10 digits.');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'lost_items'), {
        ...form,
        status: 'OPEN',
        created_at: serverTimestamp(),
      });
      setSubmitted(true);
      setForm({ studentName: '', contactPhone: '', routeNumber: routeId || '', itemDesc: '', date: '' });
      setTimeout(() => setSubmitted(false), 4000);
    } catch (err) {
      console.error(err);
      alert('Error saving to Firestore: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      {/* 1-Tap Driver Contact Card - Minimalist White & Blue */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 font-display">
          Direct Communications
        </span>
        <h3 className="text-xl font-bold text-slate-900 font-display mt-1 mb-4">
          Emergency Driver / In-Charge Dial
        </h3>

        {busData?.is_sharing && busData.contact_phone ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-blue-50/70 border border-blue-200">
            <div>
              <div className="font-bold text-slate-900 text-base font-display">
                {busData.driver_name}
              </div>
              <div className="text-xs text-slate-500">
                {busData.operated_by} • Route {routeId}
              </div>
            </div>
            <a
              href={`tel:${busData.contact_phone}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-blue-500/20 active:scale-95"
            >
              <span>📞</span> Call Operator (+91 {busData.contact_phone})
            </a>
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500 text-xs">
            {routeId ? `No active crew broadcast for Route ${routeId} at this moment.` : 'Select a route to display the assigned driver contact.'}
          </div>
        )}
      </div>

      {/* Lost Property Report Form - Minimalist White & Blue */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700 font-display">
          Campus Security Desk
        </span>
        <h3 className="text-xl font-bold text-slate-900 font-display mt-1 mb-4">
          Report Missed Item on Bus
        </h3>

        {submitted && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-4 flex items-center gap-2">
            <span>✅</span> Report logged into Firestore! The RIT Transport Admin has been notified.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Student Full Name & Roll Number
            </label>
            <input
              placeholder="e.g. Anand R (210801045)"
              value={form.studentName}
              onChange={(e) => setForm({ ...form, studentName: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-medium"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Student Contact Phone (10 Digits)
              </label>
              <span className={`text-[11px] font-bold ${form.contactPhone.length === 10 ? 'text-emerald-600' : 'text-slate-400'}`}>
                {form.contactPhone.length}/10 digits
              </span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm font-semibold">
                +91
              </div>
              <input
                placeholder="10-digit mobile number"
                value={form.contactPhone}
                onChange={handlePhoneChange}
                type="tel"
                maxLength={10}
                className="w-full glass-input rounded-xl pl-12 pr-4 py-2.5 text-sm font-semibold font-mono tracking-wider"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              RIT Bus Route Number
            </label>
            <input
              placeholder="e.g. R01A or R16A"
              value={form.routeNumber}
              onChange={(e) => setForm({ ...form, routeNumber: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Description of Missing Property
            </label>
            <textarea
              placeholder="Describe color, brand, seat row or any identifying markings…"
              value={form.itemDesc}
              onChange={(e) => setForm({ ...form, itemDesc: e.target.value })}
              rows={3}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Date Item Was Left on Bus
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-sm font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md shadow-blue-500/20 active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Submitting…' : 'Submit Property Report'}
          </button>
        </form>
      </div>
    </div>
  );
}
