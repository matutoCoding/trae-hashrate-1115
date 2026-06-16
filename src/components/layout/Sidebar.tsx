import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  MapPin,
  Sparkles,
  ReceiptIndianRupee,
  ScrollText,
  GraduationCap,
} from 'lucide-react';

const navItems = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard, end: true },
  { to: '/seats', label: '座位排期', icon: CalendarClock },
  { to: '/seats/areas', label: '区域管理', icon: MapPin },
  { to: '/allocation', label: '自动分配', icon: Sparkles },
  { to: '/pricing', label: '计费规则', icon: ReceiptIndianRupee },
  { to: '/bills', label: '账单管理', icon: ScrollText },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 h-screen sticky top-0 bg-gradient-to-b from-ink-800 via-ink-800 to-ink-900 text-ink-100 flex flex-col border-r border-amber-400/10">
      <div className="px-5 py-6 flex items-center gap-3 border-b border-ink-700/60">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-gold">
          <GraduationCap className="w-5 h-5 text-ink-900" strokeWidth={2.2} />
        </div>
        <div>
          <h1 className="font-serif text-base font-semibold text-amber-100 leading-tight">
            静读空间
          </h1>
          <p className="text-[11px] text-ink-300/80 mt-0.5">自习室管理后台</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-ink-700/80 text-amber-300 shadow-inner ring-1 ring-amber-400/20'
                    : 'text-ink-200/90 hover:bg-ink-700/40 hover:text-amber-200'
                }`
              }
            >
              <Icon
                className="w-[18px] h-[18px] shrink-0 transition-transform group-hover:scale-110"
                strokeWidth={1.8}
              />
              <span className="tracking-wide">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-ink-700/60">
        <div className="rounded-xl p-3 bg-gradient-to-br from-amber-400/15 to-transparent border border-amber-400/20">
          <p className="text-[11px] text-amber-200/90 font-medium">管理小贴士</p>
          <p className="text-[11px] text-ink-300/80 mt-1 leading-relaxed">
            高峰时段(18-22点)自动启用溢价，系统将优先分配低占用率区域以均衡负载。
          </p>
        </div>
      </div>
    </aside>
  );
}
