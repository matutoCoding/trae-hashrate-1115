import { useState, useMemo } from 'react';
import { useBillStore } from '@/store/billStore';
import { useSeatStore } from '@/store/seatStore';
import type { Bill, BillStatus, PayMethod } from '@/types';
import Modal from '@/components/common/Modal';
import StatCard from '@/components/common/StatCard';
import {
  FileText,
  Search,
  Filter,
  CalendarDays,
  DollarSign,
  Clock,
  Receipt,
  Eye,
  CreditCard,
  Undo2,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  Users,
  TrendingUp,
  Layers,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import BillDetail from './BillDetail';

const STATUS_FILTERS: Array<{ value: BillStatus | '全部'; label: string; color: string }> = [
  { value: '全部', label: '全部账单', color: 'bg-ink-50 text-ink-600 border-ink-200' },
  { value: '待付', label: '待付款', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { value: '已付', label: '已付款', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { value: '已退', label: '已退款', color: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const PAY_METHODS: PayMethod[] = ['微信', '支付宝', '现金', '会员卡'];
const PIE_COLORS = ['#1d4e3e', '#c9a961', '#8b7355', '#6b8e7b', '#a68b5b'];

export default function BillManagement() {
  const { bills, updateBillStatus, refundBill } = useBillStore();
  const { areas } = useSeatStore();
  const [status, setStatus] = useState<BillStatus | '全部'>('全部');
  const [keyword, setKeyword] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [payModal, setPayModal] = useState<Bill | null>(null);
  const [payMethod, setPayMethod] = useState<PayMethod>('微信');
  const [detailBill, setDetailBill] = useState<Bill | null>(null);

  const filtered = useMemo(() => {
    return bills.filter((b) => {
      if (status !== '全部' && b.status !== status) return false;
      if (keyword && !b.studentName.includes(keyword) && !b.id.slice(-6).includes(keyword)) return false;
      if (dateFrom && b.useDate < dateFrom) return false;
      if (dateTo && b.useDate > dateTo) return false;
      return true;
    });
  }, [bills, status, keyword, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const paid = filtered.filter((b) => b.status === '已付');
    const revenue = paid.reduce((s, b) => s + b.finalAmount, 0);
    const pending = filtered.filter((b) => b.status === '待付');
    const pendingAmount = pending.reduce((s, b) => s + b.finalAmount, 0);
    const refunded = filtered.filter((b) => b.status === '已退');
    return {
      count: filtered.length,
      revenue: Math.round(revenue * 100) / 100,
      pendingCount: pending.length,
      pendingAmount: Math.round(pendingAmount * 100) / 100,
      refundedCount: refunded.length,
    };
  }, [filtered]);

  const monthChart = useMemo(() => {
    const map = new Map<string, number>();
    filtered
      .filter((b) => b.status !== '已退')
      .forEach((b) => {
        const key = b.useDate.slice(0, 7);
        map.set(key, (map.get(key) || 0) + b.finalAmount);
      });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, revenue]) => ({
        month: month.slice(2),
        revenue: Math.round(revenue),
      }));
  }, [filtered]);

  const areaChart = useMemo(() => {
    const map = new Map<string, number>();
    filtered
      .filter((b) => b.status !== '已退')
      .forEach((b) => {
        b.seatsInfo.forEach((s) => {
          map.set(s.areaName, (map.get(s.areaName) || 0) + b.finalAmount / b.seatsInfo.length);
        });
      });
    return Array.from(map.entries()).map(([name, revenue]) => ({
      name,
      revenue: Math.round(revenue),
    }));
  }, [filtered, areas]);

  const tierChart = useMemo(() => {
    const counts: Record<string, number> = { 起步价: 0, 正常计费: 0, 封顶价: 0 };
    filtered
      .filter((b) => b.status !== '已退' && !b.isFixedMonthly)
      .forEach((b) => {
        counts[b.pricingTier] = (counts[b.pricingTier] || 0) + 1;
      });
    const fixed = filtered.filter((b) => b.isFixedMonthly && b.status !== '已退').length;
    return [
      { name: '起步价', value: counts['起步价'] || 0 },
      { name: '正常计费', value: counts['正常计费'] || 0 },
      { name: '封顶价', value: counts['封顶价'] || 0 },
      ...(fixed > 0 ? [{ name: '固定月租', value: fixed }] : []),
    ].filter((x) => x.value > 0);
  }, [filtered]);

  function confirmPay() {
    if (!payModal) return;
    updateBillStatus(payModal.id, '已付', payMethod);
    setPayModal(null);
    setPayMethod('微信');
  }

  const statusBadge = (s: BillStatus) => {
    const map: Record<BillStatus, string> = {
      待付: 'bg-amber-50 text-amber-700 border-amber-200',
      已付: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      已退: 'bg-rose-50 text-rose-700 border-rose-200',
    };
    return <span className={`badge ${map[s]}`}>{s}</span>;
  };

  if (detailBill) {
    return <BillDetail bill={detailBill} onBack={() => setDetailBill(null)} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-800 font-serif">账单管理</h1>
        <p className="text-ink-500 mt-1 text-sm">查看所有账单记录、处理付款与退款、财务数据统计</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<FileText size={22} />}
          label="账单总数"
          value={stats.count}
          suffix="笔"
          gradient="from-ink-600 to-ink-800"
          trend={{ direction: 'up', text: `本月 ${bills.filter(b => b.useDate.startsWith(new Date().toISOString().slice(0,7))).length}` }}
        />
        <StatCard
          icon={<DollarSign size={22} />}
          label="筛选营收"
          value={stats.revenue.toFixed(2)}
          prefix="¥"
          gradient="from-amber-500 to-amber-700"
          trend={{ direction: 'up', text: '已付款' }}
        />
        <StatCard
          icon={<Clock size={22} />}
          label="待收款项"
          value={stats.pendingAmount.toFixed(2)}
          prefix="¥"
          gradient="from-rose-500 to-rose-700"
          trend={{ direction: 'down', text: `${stats.pendingCount} 笔待付` }}
        />
        <StatCard
          icon={<Undo2 size={22} />}
          label="退款笔数"
          value={stats.refundedCount}
          suffix="笔"
          gradient="from-slate-500 to-slate-700"
          trend={{ direction: 'down', text: '正常范围' }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card animate-stagger">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-ink-600 to-ink-800 flex items-center justify-center text-amber-400 shadow-soft">
                <TrendingUp size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-ink-800 font-serif">月度营收趋势</h3>
                <p className="text-sm text-ink-500">近6个月已付款营收总额</p>
              </div>
            </div>
          </div>
          <div className="p-6 pt-2 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthChart} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d7" vertical={false} />
                <XAxis dataKey="month" stroke="#8b7355" fontSize={12} fontFamily="JetBrains Mono" />
                <YAxis stroke="#8b7355" fontSize={12} fontFamily="JetBrains Mono" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e8e2d7', fontFamily: 'JetBrains Mono' }}
                  formatter={(v) => [`¥${v}`, '营收']}
                />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                  {monthChart.map((_, i) => (
                    <Cell key={i} fill={i === monthChart.length - 1 ? '#c9a961' : '#1d4e3e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card animate-stagger">
          <div className="card-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-soft">
                <Layers size={20} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-ink-800 font-serif">计费类型分布</h3>
                <p className="text-sm text-ink-500">起步/正常/封顶/月租</p>
              </div>
            </div>
          </div>
          <div className="p-6 pt-2 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={tierChart}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {tierChart.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v} 笔`, n]} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card animate-stagger">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-soft">
              <Users size={20} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-ink-800 font-serif">各区域营收贡献</h3>
              <p className="text-sm text-ink-500">按座位归属区域汇总</p>
            </div>
          </div>
        </div>
        <div className="p-6 pt-2 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={areaChart} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d7" horizontal={false} />
              <XAxis type="number" stroke="#8b7355" fontSize={12} fontFamily="JetBrains Mono" />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#8b7355"
                fontSize={12}
                width={70}
                tick={{ fill: '#1d4e3e', fontWeight: 500 }}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e8e2d7', fontFamily: 'JetBrains Mono' }}
                formatter={(v) => [`¥${v}`, '营收']}
              />
              <Bar dataKey="revenue" radius={[0, 6, 6, 0]} fill="#1d4e3e" barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card animate-stagger">
        <div className="card-header flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center text-white shadow-soft">
              <Receipt size={20} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-ink-800 font-serif">账单列表</h3>
              <p className="text-sm text-ink-500">共 {filtered.length} 条记录</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setStatus(f.value)}
                className={`chip text-xs transition ${status === f.value
                  ? `${f.color} ring-2 ring-offset-1 ring-${f.color.includes('amber') ? 'amber' : f.color.includes('emerald') ? 'emerald' : f.color.includes('rose') ? 'rose' : 'ink'}-400`
                  : 'bg-white text-ink-500 border-sand-200 hover:bg-sand-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="px-6 pb-4">
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-sand-50 border border-sand-200">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <Search size={16} className="text-ink-400 shrink-0" />
              <input
                type="text"
                placeholder="搜索学员姓名或账单号后6位..."
                className="bg-transparent outline-none text-sm flex-1 placeholder:text-ink-400"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <div className="h-5 w-px bg-sand-300" />
            <Filter size={16} className="text-ink-400" />
            <div className="flex items-center gap-1.5 text-xs">
              <CalendarDays size={14} className="text-ink-400" />
              <input
                type="date"
                className="bg-white px-2 py-1 rounded-lg border border-sand-200 text-xs outline-none"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <span className="text-ink-400">至</span>
              <input
                type="date"
                className="bg-white px-2 py-1 rounded-lg border border-sand-200 text-xs outline-none"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
              {(dateFrom || dateTo) && (
                <button
                  onClick={() => { setDateFrom(''); setDateTo(''); }}
                  className="text-xs text-rose-500 hover:text-rose-600 ml-1"
                >
                  清除
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gradient-to-r from-ink-700 to-ink-800 text-white text-xs">
                <th className="text-left px-5 py-3 font-medium">账单号</th>
                <th className="text-left px-5 py-3 font-medium">学员</th>
                <th className="text-left px-5 py-3 font-medium">使用时段</th>
                <th className="text-left px-5 py-3 font-medium">座位/类型</th>
                <th className="text-center px-5 py-3 font-medium">计费档</th>
                <th className="text-right px-5 py-3 font-medium">金额</th>
                <th className="text-center px-5 py-3 font-medium">状态</th>
                <th className="text-center px-5 py-3 font-medium w-36">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center">
                    <div className="text-ink-400 text-sm">
                      <FileText size={36} className="mx-auto mb-3 opacity-50" />
                      暂无匹配的账单记录
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="border-t border-sand-100 hover:bg-sand-50 transition group">
                    <td className="px-5 py-4">
                      <div className="font-mono text-xs text-ink-600">
                        {b.id.slice(0, 6)}...{b.id.slice(-6)}
                      </div>
                      <div className="text-[10px] text-ink-400 mt-0.5">
                        {new Date(b.createdAt).toLocaleString('zh-CN')}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-ink-800">{b.studentName}</div>
                      {b.isFixedMonthly && (
                        <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 font-medium">
                          固定月租
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-ink-700">{b.useDate}</div>
                      <div className="text-xs text-ink-500 font-mono mt-0.5">
                        {b.startTime} - {b.endTime} · {b.durationMinutes}分钟
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-ink-700">
                        {b.seatsInfo.map((s, i) => (
                          <span key={i} className="inline-block mr-1">
                            <span className="font-mono text-xs bg-sand-100 px-1.5 py-0.5 rounded">
                              {s.seatNumber}
                            </span>
                          </span>
                        ))}
                      </div>
                      <div className="text-[10px] text-ink-400 mt-1">
                        {b.seatsInfo[0]?.areaName} · {b.seatsInfo.length}座
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className={`chip text-xs ${
                        b.pricingTier === '起步价'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : b.pricingTier === '封顶价'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-ink-50 text-ink-700 border-ink-200'
                      }`}>
                        {b.pricingTier}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="font-bold text-ink-800 font-mono">
                        ¥{b.finalAmount.toFixed(2)}
                      </div>
                      {(b.premiumAmount > 0 || b.discountAmount > 0) && (
                        <div className="text-[10px] font-mono text-ink-400 mt-0.5">
                          基¥{b.baseAmount.toFixed(0)}
                          {b.premiumAmount > 0 && <span className="text-rose-500"> +¥{b.premiumAmount.toFixed(0)}</span>}
                          {b.discountAmount > 0 && <span className="text-emerald-500"> -¥{b.discountAmount.toFixed(0)}</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {statusBadge(b.status)}
                      {b.status === '已付' && b.payMethod && (
                        <div className="text-[10px] text-ink-400 mt-1">{b.payMethod}</div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setDetailBill(b)}
                          className="p-2 rounded-lg text-ink-500 hover:bg-ink-50 hover:text-ink-700 transition"
                          title="查看详情"
                        >
                          <Eye size={16} />
                        </button>
                        {b.status === '待付' && (
                          <button
                            onClick={() => setPayModal(b)}
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition"
                            title="确认付款"
                          >
                            <CreditCard size={16} />
                          </button>
                        )}
                        {b.status === '已付' && (
                          <button
                            onClick={() => { if (confirm('确认退款该账单？')) refundBill(b.id); }}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                            title="退款"
                          >
                            <Undo2 size={16} />
                          </button>
                        )}
                        <button
                          className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 transition opacity-0 group-hover:opacity-100"
                          title="导出"
                        >
                          <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {payModal && (
        <Modal
          open={!!payModal}
          onClose={() => setPayModal(null)}
          title="确认收款"
          size="sm"
          footer={
            <div className="flex justify-end gap-2">
              <button onClick={() => setPayModal(null)} className="btn-secondary">取消</button>
              <button onClick={confirmPay} className="btn-primary flex items-center gap-2">
                <CheckCircle size={16} /> 确认收款 ¥{payModal.finalAmount.toFixed(2)}
              </button>
            </div>
          }
        >
          <div className="space-y-5">
            <div className="p-5 rounded-xl bg-gradient-to-br from-ink-700 to-ink-800 text-white text-center">
              <div className="text-xs text-amber-400 font-medium tracking-wider">应收金额</div>
              <div className="text-4xl font-bold font-mono mt-2 text-amber-300">
                ¥{payModal.finalAmount.toFixed(2)}
              </div>
              <div className="text-xs text-ink-300 mt-2">
                {payModal.studentName} · {payModal.useDate}
              </div>
            </div>

            <div>
              <label className="label">选择支付方式</label>
              <div className="grid grid-cols-2 gap-2">
                {PAY_METHODS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setPayMethod(m)}
                    className={`p-3 rounded-xl border-2 transition text-left ${
                      payMethod === m
                        ? 'border-ink-600 bg-ink-50 ring-2 ring-ink-200'
                        : 'border-sand-200 hover:border-ink-200'
                    }`}
                  >
                    <div className={`font-medium text-sm ${payMethod === m ? 'text-ink-800' : 'text-ink-600'}`}>
                      {m}
                    </div>
                    <div className="text-[10px] text-ink-400 mt-0.5">
                      {m === '微信' && '扫码收款'}
                      {m === '支付宝' && '扫码收款'}
                      {m === '现金' && '当面点清'}
                      {m === '会员卡' && '卡扣支付'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
