import {
  Banknote,
  Users,
  Armchair,
  Activity,
  TrendingUp,
  Calendar,
  Clock,
  ChevronRight,
  CircleDot,
} from 'lucide-react';
import StatCard from '@/components/common/StatCard';
import { useStatistics } from '@/hooks/useStatistics';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  ComposedChart,
  Area,
} from 'recharts';
import { minutesToDuration, formatDateTime } from '@/utils/time';
import { useBillStore } from '@/store/billStore';
import { useSeatStore } from '@/store/seatStore';
import { useMemo } from 'react';

const statusColorMap: Record<string, string> = {
  预订中: 'bg-sky-50 text-sky-700 border-sky-200',
  进行中: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  已完成: 'bg-ink-50 text-ink-700 border-ink-200',
  已取消: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function Dashboard() {
  const { stats, trend7, recentBookings } = useStatistics();
  const bills = useBillStore(s => s.bills);
  const areas = useSeatStore(s => s.areas);
  const seats = useSeatStore(s => s.seats);

  const areaStats = useMemo(() => {
    return areas.map(area => {
      const areaSeats = seats.filter(s => s.areaId === area.id);
      const areaBill = bills.filter(b => b.status !== '已退' && b.seatsInfo.some(si => si.areaName === area.name));
      const revenue = areaBill.reduce((sum, b) => {
        const count = b.seatsInfo.filter(si => si.areaName === area.name).length;
        return sum + (b.finalAmount * count) / b.seatsInfo.length;
      }, 0);
      return {
        name: area.name.split('·')[0],
        座位数: areaSeats.length,
        营收: Math.round(revenue),
      };
    });
  }, [areas, seats, bills]);

  return (
    <div className="space-y-6 pb-10">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="今日营收"
          value={`¥ ${stats.todayRevenue.toFixed(2)}`}
          subText={`本月累计 ¥ ${stats.monthRevenue.toFixed(2)}`}
          trend="+12.5% 环比"
          trendUp
          icon={Banknote}
          accent="amber"
          delay={0}
        />
        <StatCard
          title="座位利用率"
          value={`${stats.utilization}%`}
          subText={`在馆 ${stats.currentlyPresent} 人`}
          trend="+4.2%"
          trendUp
          icon={Activity}
          accent="green"
          delay={60}
        />
        <StatCard
          title="空闲座位"
          value={`${stats.freeSeats} / ${stats.totalSeats}`}
          subText={`占用 ${stats.occupiedSeats} 个`}
          icon={Armchair}
          accent="ink"
          delay={120}
        />
        <StatCard
          title="待处理账单"
          value={String(stats.pendingBills)}
          subText={`累计账单 ${stats.totalBills} 笔`}
          trend="需关注"
          trendUp={false}
          icon={Users}
          accent="red"
          delay={180}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 card">
          <div className="card-header">
            <div>
              <h3 className="card-title flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-amber-600" strokeWidth={2} />
                近7日经营趋势
              </h3>
              <p className="text-xs text-ink-500 mt-1">营收金额（左轴）与座位利用率（右轴）</p>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="chip bg-ink-50 text-ink-700">近7日</span>
              <span className="chip bg-sand-100 text-ink-500">近30日</span>
            </div>
          </div>
          <div className="card-body h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trend7} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9a961" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#c9a961" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#606060' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#606060' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `¥${v}`}
                  width={50}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#606060' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                  width={40}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #ebe3d3',
                    boxShadow: '0 8px 30px -4px rgba(29, 78, 62, 0.12)',
                    fontSize: 12,
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === 'revenue') return [`¥${value.toFixed(2)}`, '营收'];
                    return [`${value}%`, '利用率'];
                  }}
                />
                <Legend
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                  formatter={(v) => (v === 'revenue' ? '营收金额' : '座位利用率')}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#c9a961"
                  strokeWidth={2.5}
                  fill="url(#colorRev)"
                  dot={{ r: 4, fill: '#fff', stroke: '#c9a961', strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="utilization"
                  stroke="#1d4e3e"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title flex items-center gap-2">
              <Banknote className="w-4.5 h-4.5 text-ink-700" strokeWidth={2} />
              各区域营收
            </h3>
          </div>
          <div className="card-body h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaStats} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ebe3d3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#606060' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#606060' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `¥${v}`}
                  width={45}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #ebe3d3',
                    boxShadow: '0 8px 30px -4px rgba(29, 78, 62, 0.12)',
                    fontSize: 12,
                  }}
                  formatter={(value: any, name: string) => [
                    name === '营收' ? `¥${value}` : value,
                    name === '营收' ? '营收' : '座位数',
                  ]}
                />
                <Bar
                  dataKey="营收"
                  fill="#1d4e3e"
                  radius={[8, 8, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-amber-600" strokeWidth={2} />
              最近订座记录
            </h3>
            <p className="text-xs text-ink-500 mt-1">包含进行中和已完成的订单</p>
          </div>
          <button className="btn btn-outline btn-sm">
            查看全部
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sand-50/60 text-ink-600">
              <tr>
                <th className="text-left px-6 py-3 font-medium text-xs tracking-wider">学员信息</th>
                <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">座位</th>
                <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">日期时段</th>
                <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">时长</th>
                <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">分配方式</th>
                <th className="text-left px-4 py-3 font-medium text-xs tracking-wider">状态</th>
                <th className="text-right px-6 py-3 font-medium text-xs tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200/70">
              {recentBookings.map((bk, i) => (
                <tr
                  key={bk.id}
                  className="hover:bg-ink-50/40 transition-colors"
                  style={{ animation: `stagger-in 0.4s ${i * 40}ms ease-out both` }}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-ink-600 to-ink-800 text-amber-100 flex items-center justify-center text-xs font-semibold border-2 border-amber-400/30">
                        {bk.studentName.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-ink-800">{bk.studentName}</p>
                        <p className="text-[11px] text-ink-500 tabular">{bk.studentPhone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {bk.seatIds.slice(0, 3).map((sid, j) => {
                        const s = seats.find(x => x.id === sid);
                        return (
                          <span key={j} className="chip bg-ink-50 text-ink-700 border border-ink-200">
                            {s?.seatNumber ?? sid}
                          </span>
                        );
                      })}
                      {bk.seatIds.length > 3 && (
                        <span className="chip bg-sand-100 text-ink-600">
                          +{bk.seatIds.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-ink-700">
                      <Calendar className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      <span className="text-xs tabular">{bk.useDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-ink-600">
                      <Clock className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      <span className="text-xs tabular">
                        {bk.startTime} - {bk.endTime}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-mono tabular text-sm text-ink-700">
                      {minutesToDuration(bk.durationMinutes)}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`chip ${
                        bk.mode === 'AUTO'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}
                    >
                      {bk.mode === 'AUTO' ? '🤖 智能分配' : '✋ 手动指定'}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`badge border ${statusColorMap[bk.status] ?? 'bg-sand-100 text-ink-600'}`}
                    >
                      {bk.status === '进行中' && (
                        <CircleDot className="w-2.5 h-2.5 animate-pulse" strokeWidth={2.2} />
                      )}
                      {bk.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-ink-600 hover:text-amber-600 text-xs font-medium transition-colors">
                      详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
