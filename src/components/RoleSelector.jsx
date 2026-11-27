import { Link } from 'react-router-dom';

const roles = [
  {
    key: 'student',
    tag: 'STUDENT ACCESS',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    title: 'Student Portal',
    desc: 'Live GPS bus tracking, estimated arrival times, smart alternate bus suggestions, and 1-tap in-charge dial.',
    icon: (
      <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
    ),
  },
  {
    key: 'driver',
    tag: 'CREW TELEMETRY',
    badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
    title: 'Driver / Bus In-Charge',
    desc: 'Live digital speedometer, stream satellite telemetry every 4s, broadcast breakdown alerts, and share bus status.',
    icon: (
      <svg className="w-8 h-8 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
  },
  {
    key: 'admin',
    tag: 'DISPATCH HUB',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Transport Admin Dashboard',
    desc: 'Command-level fleet overview, live speed monitor & overspeed alerts, telemetry health, and lost & found desk.',
    icon: (
      <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

export default function RoleSelector({ onSelect }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient background soft blue glow accents */}
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-blue-400/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-sky-400/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-4xl relative z-10 flex flex-col items-center text-center">
        {/* Header Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 mb-6 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping"></span>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900">
            Rajalakshmi Institute of Technology
          </span>
        </div>

        {/* Brand Headline */}
        <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight font-display mb-4 leading-tight">
          Next-Gen Campus <br />
          <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-600 bg-clip-text text-transparent">
            Smart Transit Network
          </span>
        </h1>
        <p className="text-slate-600 text-sm md:text-base max-w-xl mb-12">
          Real-time GPS bus radar, automated arrival notifications, live speedometers, and fleet management for all official RIT transit corridors.
        </p>

        {/* Role Cards Grid */}
        <div className="grid md:grid-cols-3 gap-6 w-full text-left">
          {roles.map((r) => (
            <Link
              key={r.key}
              to={`/${r.key}`}
              className="group relative p-7 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 transition-all duration-300 flex flex-col justify-between hover:-translate-y-1 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 active:scale-[0.98]"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-105 group-hover:bg-blue-50 transition-all">
                    {r.icon}
                  </div>
                  <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ${r.badgeColor}`}>
                    {r.tag}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-2 font-display group-hover:text-blue-600 transition-colors">
                  {r.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {r.desc}
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-blue-600 transition-colors">
                <span>Enter Portal</span>
                <span className="text-base group-hover:translate-x-1.5 transition-transform">→</span>
              </div>
            </Link>
          ))}
        </div>

        {/* Footer info */}
        <div className="mt-12 text-center text-xs text-slate-400">
          Chennai - Bangalore Highway, Kuthambakkam, Poonamallee, Chennai - 600 124
        </div>
      </div>
    </div>
  );
}
