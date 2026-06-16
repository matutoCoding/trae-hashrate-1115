import { useMemo } from 'react';
import type { Bill } from '@/types';
import {
  ArrowLeft,
  FileText,
  User,
  MapPin,
  CalendarDays,
  Clock,
  Receipt,
  CreditCard,
  Undo2,
  CheckCircle2,
  XCircle,
  Crown,
  Sparkles,
  TrendingUp,
  Sun,
  Moon,
  Info,
} from 'lucide-react';
import { useBillStore } from '@/store/billStore';

const TIMELINE_ICONS: Record<string, any> = {
  created: FileText,
  booked: CalendarDays,
  paid: CreditCard,
  refunded: Undo2,
};

export default function BillDetail({ bill, onBack }: { bill: Bill; onBack: () => void }) {
  const { refundBill, updateBillStatus } = useBillStore();

  const timeline = useMemo(() => {
    const items: Array<{
      key: string;
      label: string;
      time: string;
      icon: any;
      color: string;
    }> = [];
    items.push({
      key: 'created',
      label: '账单创建',
      time: new Date(bill.createdAt).toLocaleString('zh-CN'),
      icon: FileText,
      color: 'bg-ink-500',
    });
    if (bill.status === '已付' && bill.paidAt) {
      items.push({
        key: 'paid',
        label: `付款完成（${bill.payMethod}）`,
        time: new Date(bill.paidAt).toLocaleString('zh-CN'),
        icon: CreditCard,
        color: 'bg-emerald-500',
      });
    }
    if (bill.status === '已退') {
      items.push({
        key: 'refunded',
        label: '已退款',
        time: bill.paidAt ? new Date(bill.paidAt).toLocaleString('zh-CN') : '—',
        icon: Undo2,
        color: 'bg-rose-500',
      });
    }
    return items;
  }, [bill]);

  const statusBadge = () => {
    const map = {
      待付: { bg: 'bg-amber-500', text: 'text-amber-700', border: 'bg-amber-50 border-amber-200', icon: Clock },
      已付: { bg: 'bg-emerald-500', text: 'text-emerald-700', border: 'bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
      已退: { bg: 'bg-rose-500', text: 'text-rose-700', border: 'bg-rose-50 border-rose-200', icon: XCircle },
    };
    const s = map[bill.status];
    const Icon = s.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium ${s.border} ${s.text}`}>
        <span className={`w-2 h-2 rounded-full ${s.bg} animate-pulse`} />
        <Icon size={14} />
        {bill.status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white border border-sand-200 flex items-center justify-center text-ink-500 hover:bg-sand-50 hover:text-ink-700 transition shadow-soft"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-ink-800 font-serif">账单详情</h1>
              {statusBadge()}
            </div>
            <p className="text-ink-500 mt-1 text-sm font-mono">
              账单号：{bill.id}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {bill.status === '待付' && (
            <button
              onClick={() => {
                if (confirm('确认收到款项？')) {
                  updateBillStatus(bill.id, '已付', '微信');
                }
              }}
              className="btn-primary flex items-center gap-2"
            >
              <CreditCard size={16} /> 确认收款
            </button>
          )}
          {bill.status === '已付' && (
            <button
              onClick={() => {
                if (confirm('确认要退款吗？该操作不可撤销。')) {
                  refundBill(bill.id);
                }
              }}
              className="btn-danger flex items-center gap-2"
            >
              <Undo2 size={16} /> 申请退款
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="relative overflow-hidden rounded-2xl animate-stagger">
            <div className="absolute inset-0 bg-gradient-to-br from-ink-800 via-ink-700 to-ink-800" />
            <div className="absolute top-0 right-0 w-64 h-64 -translate-y-32 translate-x-32 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 translate-y-24 -translate-x-24 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="relative p-8 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-400 text-sm font-medium tracking-wider">
                  <Receipt size={16} />
                  {bill.isFixedMonthly ? '固定座月租账单' : '计时消费账单'}
                </div>
                <div className="text-xs text-ink-300">
                  {bill.useDate}
                </div>
              </div>

              <div className="mt-8 flex items-end justify-between">
                <div>
                  <div className="text-xs text-ink-300">应收金额</div>
                  <div className="text-5xl font-bold font-mono mt-2 text-amber-300 drop-shadow">
                    ¥{bill.finalAmount.toFixed(2)}
                  </div>
                  <div className="text-xs text-ink-400 mt-2">
                    {bill.status === '已付' && bill.paidAt && `已支付 · ${new Date(bill.paidAt).toLocaleDateString()}`}
                    {bill.status === '待付' && '等待学员付款'}
                    {bill.status === '已退' && '款项已原路退回'}
                  </div>
                </div>
                <div className={`px-4 py-2 rounded-xl font-mono text-sm ${
                  bill.pricingTier === '起步价'
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : bill.pricingTier === '封顶价'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-ink-600/50 text-ink-100 border border-ink-500/30'
                }`}>
                  {bill.isFixedMonthly ? (
                    <span className="flex items-center gap-1.5">
                      <Crown size={14} /> 包月套餐
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={14} /> {bill.pricingTier}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-ink-600/50 grid grid-cols-3 gap-6 text-sm">
                <div>
                  <div className="text-xs text-ink-400 mb-1">学员</div>
                  <div className="font-medium">{bill.studentName}</div>
                </div>
                <div>
                  <div className="text-xs text-ink-400 mb-1">使用时长</div>
                  <div className="font-medium font-mono">{bill.durationMinutes}分钟</div>
                </div>
                <div>
                  <div className="text-xs text-ink-400 mb-1">座位数</div>
                  <div className="font-medium font-mono">{bill.seatsInfo.length}座</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card animate-stagger">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-ink-800 font-serif">费用明细分解</h3>
            </div>
            <div className="p-6 space-y-5">
              <div className="space-y-3">
                {bill.isFixedMonthly ? (
                  <div className="flex items-center justify-between p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                        <Crown size={20} />
                      </div>
                      <div>
                        <div className="font-medium text-ink-800">固定座月租金</div>
                        <div className="text-xs text-ink-500">专属座位 · 不限时长</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-ink-800 text-lg">
                        ¥{bill.baseAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between p-4 rounded-xl bg-sand-50 border border-sand-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-ink-600 text-white flex items-center justify-center">
                          <Clock size={20} />
                        </div>
                        <div>
                          <div className="font-medium text-ink-800">基础费用</div>
                          <div className="text-xs text-ink-500">
                            计费时长 {bill.breakdown.chargeMinutes}分钟
                            （实际 {bill.breakdown.durationMinutes}分钟）
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-ink-800 text-lg">
                          ¥{bill.breakdown.subtotal.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-ink-400 font-mono mt-0.5">
                          起步¥{bill.breakdown.basePrice} + 计时¥{bill.breakdown.hourlyAmount.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    {bill.breakdown.peakApplied && (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-rose-50 border border-rose-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-rose-500 text-white flex items-center justify-center">
                            <Moon size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-ink-800">高峰时段溢价</div>
                            <div className="text-xs text-ink-500">开始时间 {bill.startTime} 处于高峰时段</div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-rose-600 text-lg">
                          +¥{bill.breakdown.peakSurchargeAmount.toFixed(2)}
                        </div>
                      </div>
                    )}

                    {bill.breakdown.weekendApplied && (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-amber-50 border border-amber-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-amber-500 text-white flex items-center justify-center">
                            <Sun size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-ink-800">周末加价</div>
                            <div className="text-xs text-ink-500">{bill.useDate} 为周末</div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-amber-700 text-lg">
                          +¥{bill.breakdown.weekendSurchargeAmount.toFixed(2)}
                        </div>
                      </div>
                    )}

                    {bill.breakdown.capSaved !== undefined && bill.breakdown.capSaved > 0 && (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-500 text-white flex items-center justify-center">
                            <TrendingUp size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-ink-800">封顶价优惠</div>
                            <div className="text-xs text-ink-500">坐满封顶时长自动触发，学习越久越划算</div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-emerald-600 text-lg">
                          -¥{bill.breakdown.capSaved.toFixed(2)}
                        </div>
                      </div>
                    )}

                    {bill.breakdown.discountAmount > 0 && (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-200">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-sky-500 text-white flex items-center justify-center">
                            <Sparkles size={20} />
                          </div>
                          <div>
                            <div className="font-medium text-ink-800">会员折扣</div>
                            <div className="text-xs text-ink-500">专属优惠</div>
                          </div>
                        </div>
                        <div className="font-mono font-bold text-sky-600 text-lg">
                          -¥{bill.breakdown.discountAmount.toFixed(2)}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="h-px bg-gradient-to-r from-transparent via-sand-300 to-transparent my-2" />

                <div className="flex items-center justify-between p-5 rounded-xl bg-gradient-to-r from-ink-800 to-ink-700 text-white">
                  <div>
                    <div className="text-xs text-ink-300">应付总额</div>
                    <div className="text-xs text-ink-400 mt-0.5">
                      座位数 × {bill.seatsInfo.length}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold font-mono text-amber-300">
                      ¥{bill.finalAmount.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-ink-400 mt-0.5">
                      base ¥{bill.baseAmount.toFixed(2)}
                      {bill.premiumAmount > 0 && ` + premium ¥${bill.premiumAmount.toFixed(2)}`}
                      {bill.discountAmount > 0 && ` - discount ¥${bill.discountAmount.toFixed(2)}`}
                    </div>
                  </div>
                </div>
              </div>

              {bill.breakdown.memo && (
                <div className="p-4 rounded-xl bg-sand-50 border border-sand-200">
                  <div className="text-xs font-medium text-ink-500 mb-2 flex items-center gap-1">
                    <Info size={12} /> 计费说明
                  </div>
                  <p className="text-sm text-ink-600 leading-relaxed">{bill.breakdown.memo}</p>
                </div>
              )}
            </div>
          </div>

          <div className="card animate-stagger">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-ink-800 font-serif">业务时间线</h3>
            </div>
            <div className="p-6">
              <div className="relative">
                <div className="absolute left-[19px] top-2 bottom-2 w-px bg-sand-200" />
                <div className="space-y-6">
                  {timeline.map((t, i) => {
                    const Icon = t.icon;
                    return (
                      <div key={t.key} className="relative flex gap-4 pl-0">
                        <div className={`w-10 h-10 rounded-full ${t.color} text-white flex items-center justify-center shadow-soft z-10 shrink-0`}>
                          <Icon size={18} />
                        </div>
                        <div className="flex-1 pt-1">
                          <div className="font-medium text-ink-800">{t.label}</div>
                          <div className="text-xs text-ink-400 mt-0.5 font-mono">{t.time}</div>
                        </div>
                        {i === timeline.length - 1 && (
                          <span className="chip bg-emerald-50 text-emerald-700 border-emerald-200 text-xs h-fit mt-1.5">
                            当前状态
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card animate-stagger">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <User size={18} className="text-ink-500" />
                <h3 className="text-lg font-semibold text-ink-800 font-serif">学员信息</h3>
              </div>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center text-2xl font-serif shadow-soft">
                  {bill.studentName.slice(-1)}
                </div>
                <div>
                  <div className="text-xl font-bold text-ink-800 font-serif">{bill.studentName}</div>
                  <div className="text-xs text-ink-400 font-mono mt-0.5">ID: {bill.studentId}</div>
                </div>
              </div>
              <div className="mt-5 pt-5 border-t border-sand-200 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-ink-400 mb-1">关联订座</div>
                  <div className="font-mono text-ink-700 text-xs truncate">{bill.bookingId}</div>
                </div>
                <div>
                  <div className="text-xs text-ink-400 mb-1">账单类型</div>
                  <div className="text-ink-700">{bill.isFixedMonthly ? '固定月租' : '按时计费'}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card animate-stagger">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <MapPin size={18} className="text-ink-500" />
                <h3 className="text-lg font-semibold text-ink-800 font-serif">座位明细</h3>
              </div>
            </div>
            <div className="p-6 pt-3 space-y-2">
              {bill.seatsInfo.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-sand-50 border border-sand-200 hover:bg-sand-100 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-mono font-bold ${
                      s.type === 'VIP'
                        ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-white'
                        : s.type === '靠窗'
                          ? 'bg-sky-100 text-sky-700'
                          : s.type === '静音'
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-ink-100 text-ink-700'
                    }`}>
                      {s.seatNumber}
                    </div>
                    <div>
                      <div className="font-medium text-sm text-ink-800">{s.areaName}</div>
                      <div className="text-[10px] text-ink-500">{s.type}座</div>
                    </div>
                  </div>
                  {s.type === 'VIP' && (
                    <Crown size={14} className="text-amber-500" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card animate-stagger">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <CalendarDays size={18} className="text-ink-500" />
                <h3 className="text-lg font-semibold text-ink-800 font-serif">使用时段</h3>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-gradient-to-br from-ink-50 to-sand-100 border border-ink-100">
                <div className="text-xs text-ink-400 mb-1">使用日期</div>
                <div className="text-xl font-bold text-ink-800 font-serif">{bill.useDate}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-sand-50 border border-sand-200 text-center">
                  <div className="text-[10px] text-ink-400 mb-1">开始时间</div>
                  <div className="text-lg font-bold font-mono text-ink-800">{bill.startTime}</div>
                </div>
                <div className="p-3 rounded-xl bg-sand-50 border border-sand-200 text-center">
                  <div className="text-[10px] text-ink-400 mb-1">结束时间</div>
                  <div className="text-lg font-bold font-mono text-ink-800">{bill.endTime}</div>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                <Clock size={16} className="text-amber-600" />
                <span className="text-sm text-amber-800 font-medium">
                  总时长 <span className="font-bold font-mono mx-1">{bill.durationMinutes}</span> 分钟
                  （{Math.floor(bill.durationMinutes / 60)}h {bill.durationMinutes % 60}m）
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
