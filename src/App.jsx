import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import RoleSelector from './components/RoleSelector';
import StudentPortal from './components/StudentPortal';
import DriverPortal from './components/DriverPortal';
import AdminDashboard from './components/AdminDashboard';

function NavigationLayout({ children, title }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 selection:bg-blue-600 selection:text-white">
      {/* Top Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 md:px-8 py-3.5 flex items-center justify-between shadow-sm">
        <Link to="/" className="flex items-center gap-3.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center font-black text-white text-lg shadow-md shadow-blue-500/20 font-display group-hover:scale-105 transition-transform">
            RIT
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-extrabold tracking-tight text-slate-900 font-display">
                SMART TRANSIT
              </h1>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md bg-blue-50 text-blue-700 border border-blue-200/80">
                Poonamallee
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {title}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            RTDB Connected
          </div>

          <Link
            to="/"
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold tracking-wide bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 hover:border-slate-300 transition-all active:scale-95 shadow-sm"
          >
            <span>⇄</span> Switch Portal
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleSelector />} />
        <Route
          path="/student"
          element={
            <NavigationLayout title="Student Transit Hub">
              <StudentPortal />
            </NavigationLayout>
          }
        />
        <Route
          path="/driver"
          element={
            <NavigationLayout title="Driver & Bus In-Charge Control">
              <DriverPortal />
            </NavigationLayout>
          }
        />
        <Route
          path="/admin"
          element={
            <NavigationLayout title="Command & Dispatch Center">
              <AdminDashboard />
            </NavigationLayout>
          }
        />
        <Route path="*" element={<RoleSelector />} />
      </Routes>
    </BrowserRouter>
  );
}
