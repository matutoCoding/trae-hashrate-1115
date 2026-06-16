import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { useInitialize } from '@/hooks/useInitialize';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import Dashboard from '@/pages/Dashboard';
import SeatSchedule from '@/pages/SeatSchedule';
import AreaManagement from '@/pages/AreaManagement';
import AutoAllocation from '@/pages/AutoAllocation';
import PricingRules from '@/pages/PricingRules';
import BillManagement from '@/pages/BillManagement';
import { BookOpen, Loader2 } from 'lucide-react';

function Layout() {
  return (
    <div className="flex min-h-screen bg-sand-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-6 lg:p-8 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-800 via-ink-800 to-ink-900 flex items-center justify-center">
      <div className="text-center">
        <div className="relative inline-block">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-gold animate-pulse">
            <BookOpen className="w-10 h-10 text-ink-900" strokeWidth={2} />
          </div>
          <div className="absolute -inset-1 rounded-2xl border-2 border-amber-400/30 animate-ping" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-amber-100 mt-8 tracking-wider">
          静读空间管理后台
        </h1>
        <p className="text-ink-300 mt-2 text-sm">正在初始化数据...</p>
        <div className="flex items-center justify-center gap-2 mt-8 text-amber-300 text-sm">
          <Loader2 size={16} className="animate-spin" />
          <span className="font-mono tracking-wide">loading modules</span>
        </div>
        <div className="w-64 h-1 mx-auto mt-6 rounded-full bg-ink-700 overflow-hidden">
          <div className="h-full w-1/2 bg-gradient-to-r from-amber-400 to-amber-600 rounded-full animate-[pulse_1.5s_ease-in-out_infinite]" style={{ animation: 'shimmer 1.5s infinite' }} />
        </div>
      </div>
      <style>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  );
}

function NotFound() {
  const loc = useLocation();
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="text-8xl font-serif font-bold text-ink-200">404</div>
        <h2 className="text-xl font-serif text-ink-700 mt-4">页面未找到</h2>
        <p className="text-sm text-ink-500 mt-2 font-mono">{loc.pathname}</p>
      </div>
    </div>
  );
}

function AppRoutes() {
  const ready = useInitialize();
  if (!ready) return <LoadingScreen />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/seats" element={<SeatSchedule />} />
        <Route path="/seats/areas" element={<AreaManagement />} />
        <Route path="/allocation" element={<AutoAllocation />} />
        <Route path="/pricing" element={<PricingRules />} />
        <Route path="/bills" element={<BillManagement />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
