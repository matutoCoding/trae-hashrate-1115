import { useLocation } from 'react-router-dom';
import { Bell, Search, User } from 'lucide-react';
import { useMemo } from 'react';
import { todayStr, nowTimeStr } from '@/utils/time';
import { useBillStore } from '@/store/billStore';

const routeNames: Record<string, { title: string; breadcrumb: string[] }> = {
  '/': { title: '数据总览', breadcrumb: ['首页', '仪表盘'] },
  '/seats': { title: '座位排期', breadcrumb: ['首页', '座位管理', '座位排期'] },
  '/seats/areas': { title: '区域管理', breadcrumb: ['首页', '座位管理', '区域管理'] },
  '/allocation': { title: '智能分配', breadcrumb: ['首页', '运营', '自动分配'] },
  '/pricing': { title: '计费规则', breadcrumb: ['首页', '配置', '计费规则'] },
  '/bills': { title: '账单管理', breadcrumb: ['首页', '财务', '账单管理'] },
};

export default function Header() {
  const location = useLocation();
  const meta = routeNames[location.pathname] ?? { title: '页面', breadcrumb: ['首页'] };
  const bills = useBillStore(s => s.bills);
  const stats = useMemo(() => useBillStore.getState().getStatistics(), [bills.length]);

  return (
    <header className="sticky top-0 z-20 bg-sand-50/80 backdrop-blur-md border-b border-sand-200/80">
      <div className="px-8 py-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-ink-500 tracking-wider">
            {meta.breadcrumb.map((b, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <span className="text-sand-400">/</span>}
                <span className={i === meta.breadcrumb.length - 1 ? 'text-amber-600 font-medium' : ''}>
                  {b}
                </span>
              </span>
            ))}
          </div>
          <h2 className="font-serif text-xl text-ink-800 font-semibold mt-1">
            {meta.title}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-lg bg-white/60 border border-sand-200/60">
            <Search className="w-4 h-4 text-ink-400" strokeWidth={1.8} />
            <input
              type="text"
              placeholder="搜索学员/订单/座位..."
              className="w-52 bg-transparent text-sm text-ink-700 placeholder:text-ink-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3 text-right pr-2 border-r border-sand-300/80">
            <div className="font-mono text-sm font-medium text-ink-700 tabular">
              ¥ {stats.todayRevenue.toFixed(2)}
            </div>
            <div className="text-[10px] text-ink-500">
              今日营收 · {todayStr()} {nowTimeStr()}
            </div>
          </div>

          <button className="relative p-2 rounded-lg hover:bg-white/80 transition-colors">
            <Bell className="w-5 h-5 text-ink-600" strokeWidth={1.8} />
            {stats.pendingBills > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white"></span>
            )}
          </button>

          <div className="flex items-center gap-2.5 pl-1">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-ink-700 to-ink-800 flex items-center justify-center border-2 border-amber-400/40">
              <User className="w-4.5 h-4.5 text-amber-100" strokeWidth={1.8} />
            </div>
            <div className="hidden md:block">
              <div className="text-sm font-medium text-ink-800">管理员</div>
              <div className="text-[10px] text-ink-500">超级权限</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
