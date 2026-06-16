import { useState, useMemo } from 'react';
import {
  Sparkles,
  UserPlus,
  Calendar as CalendarIcon,
  Clock,
  Users,
  CheckCircle2,
  RefreshCw,
  Hand,
  Wand2,
  Shield,
  Scale,
  Layers,
  Crown,
  Zap,
  X,
  Eye,
  CreditCard,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import SeatGrid from '@/components/seats/SeatGrid';
import Modal from '@/components/common/Modal';
import { useSeatStore } from '@/store/seatStore';
import { useBookingStore } from '@/store/bookingStore';
import { usePricingStore } from '@/store/pricingStore';
import { useBillStore } from '@/store/billStore';
import { findBestSeats, isSeatAvailable } from '@/utils/allocation';
import { calculateBookingFee } from '@/utils/pricing';
import { todayStr, diffMinutes, minutesToDuration, addMonths } from '@/utils/time';
import type { SeatType, AllocationResult, Seat } from '@/types';

export default function AutoAllocation() {
  const areas = useSeatStore(s => s.areas);
  const seats = useSeatStore(s => s.seats);
  const bookings = useBookingStore(s => s.bookings);
  const createBooking = useBookingStore(s => s.createBooking);
  const incrementUsage = useSeatStore(s => s.incrementUsage);
  const createBill = useBillStore(s => s.createBillFromBooking);
  const updateBillStatus = useBillStore(s => s.updateBillStatus);
  const rule = usePricingStore(s => s.rule);

  const [mode, setMode] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [isMonthly, setIsMonthly] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [useDate, setUseDate] = useState(todayStr());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('14:00');
  const [count, setCount] = useState(2);

  const [prioContiguous, setPrioContiguous] = useState(true);
  const [allowCross, setAllowCross] = useState(false);
  const [prioAreas, setPrioAreas] = useState<string[]>([]);
  const [prioTypes, setPrioTypes] = useState<SeatType[]>([]);

  const [manualSeatIds, setManualSeatIds] = useState<string[]>([]);
  const [result, setResult] = useState<AllocationResult | null>(null);
  const [resultMsg, setResultMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState(false);
  const [billResult, setBillResult] = useState<{ id: string; amount: number; bookingId: string } | null>(null);

  const duration = useMemo(() => diffMinutes(startTime, endTime), [startTime, endTime]);
  const selectedSeatIds = mode === 'AUTO' ? (result?.seatIds ?? []) : manualSeatIds;

  const feePreview = useMemo(() => {
    if (isMonthly) {
      return {
        tier: '月租',
        perSeat: rule.monthlyFixedPrice,
        total: rule.monthlyFixedPrice * (mode === 'AUTO' ? count : manualSeatIds.length),
        memo: '固定座月租，整月不限时使用',
      } as const;
    }
    if (duration <= 0) return null;
    const fee = calculateBookingFee(duration, useDate, startTime, rule);
    const n = mode === 'AUTO' ? count : manualSeatIds.length;
    return {
      tier: fee.tier,
      perSeat: fee.finalAmount,
      total: fee.finalAmount * n,
      memo: fee.breakdown.memo,
    } as const;
  }, [duration, useDate, startTime, rule, count, manualSeatIds.length, mode, isMonthly]);

  function runAllocation() {
    setResult(null);
    setResultMsg('');
    if (!studentName.trim() || !studentPhone.trim()) {
      setResultMsg('请填写学员姓名和手机号');
      return;
    }
    if (duration <= 0 && !isMonthly) {
      setResultMsg('结束时间需晚于开始时间');
      return;
    }
    if (count <= 0) {
      setResultMsg('请选择有效的订座人数');
      return;
    }

    const allResult = findBestSeats(
      {
        date: useDate,
        startTime: isMonthly ? '00:00' : startTime,
        endTime: isMonthly ? '23:59' : endTime,
        count,
        preferences: {
          seatTypes: prioTypes.length > 0 ? prioTypes : undefined,
          areaIds: prioAreas.length > 0 ? prioAreas : undefined,
          prioritizeContiguous: prioContiguous,
          allowCrossArea: allowCross,
        },
      },
      seats,
      areas,
      bookings,
    );

    if (!allResult) {
      setResultMsg(`空闲座位不足！该时段可用座位数不够 ${count} 个`);
      return;
    }
    setResult(allResult);
    setResultMsg('');
  }

  function toggleArea(id: string) {
    setPrioAreas(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id],
    );
  }
  function toggleType(t: SeatType) {
    setPrioTypes(prev =>
      prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t],
    );
  }

  function handleManualSeatClick(seat: Seat) {
    if (!isSeatAvailable(seat.id, useDate, startTime, endTime, bookings, seats)) return;
    setManualSeatIds(prev =>
      prev.includes(seat.id) ? prev.filter(x => x !== seat.id) : [...prev, seat.id],
    );
  }

  function validateAndConfirm() {
    if (!studentName.trim() || !studentPhone.trim()) {
      setResultMsg('请填写学员姓名和手机号');
      return;
    }
    if (mode === 'AUTO') {
      if (!result) {
        setResultMsg('请先点击「智能分配」获取推荐方案');
        return;
      }
    } else {
      if (manualSeatIds.length === 0) {
        setResultMsg('请在下方座位图中选择至少 1 个座位');
        return;
      }
    }
    setConfirmModal(true);
  }

  function submitBooking() {
    const seatIds = [...selectedSeatIds];
    const effectiveEnd = isMonthly ? '23:59' : endTime;
    const effectiveStart = isMonthly ? '00:00' : startTime;
    const effectiveDuration = isMonthly ? 8 * 60 : duration;
    const booking = createBooking({
      studentName: studentName.trim(),
      studentPhone: studentPhone.trim(),
      seatIds,
      mode,
      useDate,
      startTime: effectiveStart,
      endTime: effectiveEnd,
      allocationReason:
        mode === 'AUTO'
          ? result?.reason ?? '系统择优分配'
          : `管理员手动指定 ${seatIds.length} 个座位`,
      isFixedMonthly: isMonthly,
    });

    incrementUsage(seatIds);

    const bill = createBill({
      bookingId: booking.id,
      studentId: booking.studentId,
      studentName: booking.studentName,
      seatIds,
      seats,
      areas,
      useDate,
      startTime: effectiveStart,
      endTime: effectiveEnd,
      durationMinutes: effectiveDuration,
      rule,
      isFixedMonthly: isMonthly,
      monthlyPrice: isMonthly ? rule.monthlyFixedPrice : undefined,
    });

    updateBillStatus(bill.id, '已付', '微信');

    setConfirmModal(false);
    setBillResult({ id: bill.id, amount: bill.finalAmount, bookingId: booking.id });
    setResult(null);
    setManualSeatIds([]);
    setStudentName('');
    setStudentPhone('');
  }

  const confirmSeatsInfo = useMemo(() => {
    return selectedSeatIds.map(id => {
      const s = seats.find(x => x.id === id);
      const a = areas.find(ar => ar.id === s?.areaId);
      return { seat: s!, areaName: a?.name ?? '' };
    });
  }, [selectedSeatIds, seats, areas]);

  return (
    <div className="space-y-5 pb-10">
      {billResult && (
        <div className="card p-5 bg-gradient-to-br from-emerald-50 to-white border-emerald-200">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-soft">
                <CheckCircle2 className="w-7 h-7" strokeWidth={2} />
              </div>
              <div>
                <h4 className="font-serif text-lg font-semibold text-ink-800">订座成功！</h4>
                <p className="text-xs text-ink-500 mt-0.5">
                  订单号 <span className="font-mono tabular">{billResult.bookingId.slice(-10)}</span> ·
                  账单号 <span className="font-mono tabular">{billResult.id.slice(-10)}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-ink-500">实收金额</p>
                <p className="stat-value text-2xl text-amber-600 tabular">
                  ¥ {billResult.amount.toFixed(2)}
                </p>
              </div>
              <button
                onClick={() => setBillResult(null)}
                className="p-1.5 rounded-lg hover:bg-white/80 text-ink-400 hover:text-ink-700 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title flex items-center gap-2">
                <UserPlus className="w-4.5 h-4.5 text-amber-600" strokeWidth={2} />
                学员信息与订座设置
              </h3>
              <div className="flex rounded-xl border border-sand-300 overflow-hidden p-0.5">
                <button
                  onClick={() => setMode('AUTO')}
                  className={`px-4 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
                    mode === 'AUTO'
                      ? 'bg-ink-800 text-amber-100 shadow-soft'
                      : 'text-ink-600 hover:bg-sand-100'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                  智能分配
                </button>
                <button
                  onClick={() => setMode('MANUAL')}
                  className={`px-4 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all ${
                    mode === 'MANUAL'
                      ? 'bg-ink-800 text-amber-100 shadow-soft'
                      : 'text-ink-600 hover:bg-sand-100'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" strokeWidth={1.8} />
                  手动指定
                </button>
              </div>
            </div>
            <div className="card-body space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">学员姓名 *</label>
                  <input
                    className="input"
                    placeholder="请输入姓名"
                    value={studentName}
                    onChange={e => setStudentName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">联系电话 *</label>
                  <input
                    className="input tabular"
                    placeholder="请输入手机号"
                    value={studentPhone}
                    onChange={e => setStudentPhone(e.target.value)}
                  />
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-white border border-amber-200/60 cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <Crown className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-800">固定座月租模式</p>
                    <p className="text-[11px] text-ink-500 mt-0.5">
                      整月专属座位，不限时使用，月租 ¥
                      <span className="font-mono tabular text-amber-700">{rule.monthlyFixedPrice}</span>
                      /座
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="w-5 h-5 rounded border-sand-300 text-amber-600 focus:ring-amber-400"
                  checked={isMonthly}
                  onChange={e => setIsMonthly(e.target.checked)}
                />
              </label>

              {!isMonthly && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="label flex items-center gap-1.5">
                      <CalendarIcon className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      使用日期
                    </label>
                    <input
                      type="date"
                      className="input"
                      value={useDate}
                      onChange={e => setUseDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      开始时间
                    </label>
                    <input
                      type="time"
                      className="input tabular"
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      结束时间
                    </label>
                    <input
                      type="time"
                      className="input tabular"
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-ink-400" strokeWidth={1.8} />
                      订座人数
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCount(c => Math.max(1, c - 1))}
                        className="w-9 h-10 rounded-lg bg-sand-100 border border-sand-300 text-ink-700 hover:bg-sand-200 transition-colors font-semibold"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        className="input !text-center font-semibold !h-10"
                        value={count}
                        onChange={e => setCount(parseInt(e.target.value) || 1)}
                      />
                      <button
                        onClick={() => setCount(c => c + 1)}
                        className="w-9 h-10 rounded-lg bg-sand-100 border border-sand-300 text-ink-700 hover:bg-sand-200 transition-colors font-semibold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!isMonthly && duration > 0 && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-600 p-3 rounded-xl bg-sand-50/70 border border-sand-200/60">
                  <span className="chip bg-white border border-sand-200 text-ink-700">
                    <Clock className="w-3 h-3" strokeWidth={1.8} />
                    使用时长：{minutesToDuration(duration)}
                  </span>
                  {feePreview && (
                    <>
                      <span className="chip bg-white border border-sand-200 text-ink-700">
                        <Zap className="w-3 h-3 text-amber-600" strokeWidth={1.8} />
                        计费层级：{feePreview.tier}
                      </span>
                      <span className="chip bg-amber-50 border border-amber-200 text-amber-700">
                        <CreditCard className="w-3 h-3" strokeWidth={1.8} />
                        预估：<span className="font-semibold tabular">¥{feePreview.total.toFixed(2)}</span>
                        <span className="opacity-60">（¥{feePreview.perSeat.toFixed(2)}/座）</span>
                      </span>
                    </>
                  )}
                </div>
              )}

              {mode === 'AUTO' && (
                <div className="space-y-4 pt-3 border-t border-sand-200/70">
                  <p className="section-title">
                    <Shield className="w-4 h-4 text-ink-700" strokeWidth={2} />
                    分配偏好配置
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="flex items-center justify-between p-3 rounded-xl bg-sand-50/60 border border-sand-200/60 cursor-pointer hover:bg-white transition-colors">
                      <div>
                        <p className="text-sm font-medium text-ink-800 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-ink-600" strokeWidth={1.8} />
                          优先连续座位
                        </p>
                        <p className="text-[11px] text-ink-500 mt-0.5">
                          多人预订时尽量分配在同一排相邻位置
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={prioContiguous}
                        onChange={e => setPrioContiguous(e.target.checked)}
                        className="w-4.5 h-4.5 rounded border-sand-300 text-ink-800 focus:ring-amber-400"
                      />
                    </label>
                    <label className="flex items-center justify-between p-3 rounded-xl bg-sand-50/60 border border-sand-200/60 cursor-pointer hover:bg-white transition-colors">
                      <div>
                        <p className="text-sm font-medium text-ink-800 flex items-center gap-1.5">
                          <Scale className="w-3.5 h-3.5 text-ink-600" strokeWidth={1.8} />
                          允许跨区域
                        </p>
                        <p className="text-[11px] text-ink-500 mt-0.5">
                          单区域座位不足时允许拆分到多个区域
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={allowCross}
                        onChange={e => setAllowCross(e.target.checked)}
                        className="w-4.5 h-4.5 rounded border-sand-300 text-ink-800 focus:ring-amber-400"
                      />
                    </label>
                  </div>

                  <div>
                    <p className="label mb-2">偏好区域（不选=全部可用）</p>
                    <div className="flex flex-wrap gap-2">
                      {areas.map(a => (
                        <button
                          key={a.id}
                          onClick={() => toggleArea(a.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                            prioAreas.includes(a.id)
                              ? 'bg-ink-800 text-amber-100 border-ink-700 shadow-soft'
                              : 'bg-white text-ink-600 border-sand-300 hover:bg-sand-50'
                          }`}
                        >
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                            style={{ backgroundColor: a.colorTag }}
                          />
                          {a.name.split('·')[1] ?? a.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="label mb-2">偏好座位类型（不选=全部）</p>
                    <div className="flex flex-wrap gap-2">
                      {(['普通', '靠窗', '静音', 'VIP'] as SeatType[]).map(t => {
                        const colors: Record<SeatType, string> = {
                          普通: 'bg-ink-100 text-ink-700',
                          靠窗: 'bg-sky-100 text-sky-700',
                          静音: 'bg-violet-100 text-violet-700',
                          VIP: 'bg-amber-100 text-amber-700',
                        };
                        const active = prioTypes.includes(t);
                        return (
                          <button
                            key={t}
                            onClick={() => toggleType(t)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                              active
                                ? `${colors[t]} border-current shadow-soft ring-2 ring-offset-1`
                                : 'bg-white text-ink-600 border-sand-300 hover:bg-sand-50'
                            }`}
                          >
                            {t}座位
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {mode === 'AUTO' ? (
                  <button onClick={runAllocation} className="btn btn-primary btn-lg">
                    <Sparkles className="w-4.5 h-4.5" strokeWidth={2} />
                    执行智能分配
                  </button>
                ) : (
                  <button
                    onClick={() => setManualSeatIds([])}
                    className="btn btn-secondary btn-lg"
                  >
                    <RefreshCw className="w-4 h-4" strokeWidth={1.8} />
                    清空选择（{manualSeatIds.length}）
                  </button>
                )}
                <button
                  onClick={validateAndConfirm}
                  className="btn btn-outline btn-lg ml-auto"
                  disabled={selectedSeatIds.length === 0 && mode === 'MANUAL'}
                >
                  <Eye className="w-4 h-4" strokeWidth={1.8} />
                  预览并确认
                  <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>

              {resultMsg && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" strokeWidth={1.8} />
                  {resultMsg}
                </div>
              )}

              {result && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-ink-50 via-white to-amber-50/40 border border-amber-300/40 shadow-soft">
                  <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-4.5 h-4.5 text-amber-600" strokeWidth={2} />
                        <h4 className="font-serif text-base font-semibold text-ink-800">
                          推荐分配方案
                        </h4>
                        <span className="chip bg-ink-800 text-amber-100 tabular">
                          评分 {Math.round(result.score * 100)}
                        </span>
                      </div>
                      <p className="text-xs text-ink-500">{result.reason}</p>
                    </div>
                    <button
                      onClick={runAllocation}
                      className="btn btn-outline btn-sm"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.8} />
                      重新分配
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <ScoreCard label="连续度" value={result.details.contiguousScore} />
                    <ScoreCard label="区域均衡" value={result.details.areaBalanceScore} />
                    <ScoreCard label="座位均衡" value={result.details.seatBalanceScore} />
                    <ScoreCard label="类型偏好" value={result.details.typePreferenceScore} />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {result.seatIds.map((sid, i) => {
                      const s = seats.find(x => x.id === sid);
                      const a = areas.find(ar => ar.id === s?.areaId);
                      return (
                        <div
                          key={sid}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-amber-300/50 shadow-sm"
                        >
                          <span className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-400 to-amber-500 text-white text-[11px] font-semibold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-ink-800 tabular">
                              {s?.seatNumber}
                            </p>
                            <p className="text-[10px] text-ink-500">
                              {a?.name.split('·')[1] ?? a?.name} · {s?.type}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                {mode === 'AUTO' ? '分配结果座位图预览' : '点击座位手动选择（最多高亮显示已选）'}
              </h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="chip bg-amber-50 border border-amber-200 text-amber-700">
                  已选择：{selectedSeatIds.length} 个
                </span>
              </div>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-5">
                {areas.map(area => (
                  <SeatGrid
                    key={area.id}
                    area={area}
                    seats={seats}
                    bookings={bookings}
                    date={useDate}
                    startTime={isMonthly ? '00:00' : startTime}
                    endTime={isMonthly ? '23:59' : endTime}
                    selectedSeatIds={selectedSeatIds}
                    highlightSelected={true}
                    onSeatClick={mode === 'MANUAL' ? handleManualSeatClick : undefined}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card sticky top-28">
            <div className="card-header">
              <h3 className="card-title flex items-center gap-2">
                <CreditCard className="w-4.5 h-4.5 text-amber-600" strokeWidth={2} />
                费用预览
              </h3>
            </div>
            <div className="card-body space-y-5">
              <div className="text-center p-5 rounded-2xl bg-gradient-to-br from-ink-800 via-ink-700 to-ink-900 text-amber-100 shadow-lift relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/10 rounded-full blur-3xl" />
                <p className="text-xs text-amber-200/70 tracking-wider">TOTAL AMOUNT</p>
                <p className="stat-value text-4xl mt-2 text-amber-100 tabular">
                  ¥ {feePreview ? feePreview.total.toFixed(2) : '0.00'}
                </p>
                {feePreview && (
                  <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-[11px]">
                    {isMonthly ? (
                      <>整月固定座专属</>
                    ) : (
                      <>
                        计费层级：<span className="font-semibold">{feePreview.tier}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3 text-sm">
                <Row label="学员姓名" value={studentName || '—'} />
                <Row label="联系电话" value={studentPhone || '—'} mono />
                <Row label="使用模式" value={isMonthly ? '月租模式' : `${minutesToDuration(duration || 0)}`} />
                {!isMonthly && (
                  <>
                    <Row label="日期时段" value={`${useDate} ${startTime}-${endTime}`} mono />
                    <Row label="分配方式" value={mode === 'AUTO' ? '智能择优分配' : '管理员手动指定'} />
                  </>
                )}
                <Row
                  label="座位数量"
                  value={`${mode === 'AUTO' ? count : manualSeatIds.length} 座`}
                  highlight
                />
                {!isMonthly && feePreview && (
                  <div className="pt-3 border-t border-sand-200/70 space-y-2">
                    <Row label="起步价（含1小时）" value={`¥ ${rule.basePrice.toFixed(2)}`} />
                    <Row
                      label="超时时长费"
                      value={`¥ ${feePreview.perSeat > rule.basePrice ? (feePreview.perSeat - rule.basePrice).toFixed(2) : '0.00'}`}
                    />
                    <Row
                      label="封顶价优惠"
                      value={
                        feePreview.tier === '封顶价'
                          ? `已封顶，节省 ¥ ${(rule.basePrice + (duration / 60) * rule.hourlyRate - rule.capPrice).toFixed(2)}`
                          : '未触发'
                      }
                      accent={feePreview.tier === '封顶价' ? 'green' : 'gray'}
                    />
                  </div>
                )}
                {feePreview?.memo && !isMonthly && (
                  <div className="mt-3 p-3 rounded-xl bg-sand-50 border border-sand-200/70 text-[11px] text-ink-500 leading-relaxed">
                    💡 {feePreview.memo}
                  </div>
                )}
              </div>

              <button
                onClick={validateAndConfirm}
                disabled={selectedSeatIds.length === 0 && mode === 'MANUAL'}
                className="w-full btn btn-primary btn-lg"
              >
                <CheckCircle2 className="w-4.5 h-4.5" strokeWidth={2} />
                确认订座并生成账单
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={confirmModal}
        onClose={() => setConfirmModal(false)}
        title="确认订座信息"
        size="md"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setConfirmModal(false)}>
              返回修改
            </button>
            <button className="btn btn-primary" onClick={submitBooking}>
              <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
              确认并生成账单
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-white border border-amber-200/60">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Row label="学员" value={studentName} />
              <Row label="电话" value={studentPhone} mono />
              <Row label="模式" value={isMonthly ? '月租' : '按时'} />
              {!isMonthly && (
                <>
                  <Row label="日期" value={useDate} mono />
                  <Row label="时段" value={`${startTime} - ${endTime}`} mono />
                  <Row label="时长" value={minutesToDuration(duration)} />
                </>
              )}
              <Row label="座位数" value={`${selectedSeatIds.length} 个`} highlight />
            </div>
          </div>
          <div>
            <p className="label">分配座位明细</p>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {confirmSeatsInfo.map((info, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-xl bg-sand-50 border border-sand-200/60"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-ink-700 to-ink-800 text-amber-100 text-xs font-semibold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-mono tabular font-semibold text-ink-800">
                        {info.seat.seatNumber}
                      </p>
                      <p className="text-[11px] text-ink-500">
                        {info.areaName} · {info.seat.type}
                      </p>
                    </div>
                  </div>
                  {!isMonthly && feePreview && (
                    <span className="font-mono tabular text-sm text-amber-700 font-semibold">
                      ¥ {feePreview.perSeat.toFixed(2)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between p-4 rounded-xl bg-ink-800 text-amber-100">
            <div>
              <p className="text-[11px] text-amber-200/70 tracking-wider">应付总金额</p>
              <p className="stat-value text-3xl tabular mt-1">
                ¥ {feePreview?.total.toFixed(2) ?? '0.00'}
              </p>
            </div>
            <div className="text-[11px] text-amber-200/70 text-right leading-relaxed">
              确认后将自动<br />生成账单并标记已支付
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  highlight,
  accent = 'ink',
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  accent?: 'ink' | 'green' | 'gray';
}) {
  const color =
    accent === 'green'
      ? 'text-emerald-600'
      : accent === 'gray'
      ? 'text-ink-500'
      : highlight
      ? 'text-amber-700 font-semibold'
      : 'text-ink-800';
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-ink-500">{label}</span>
      <span className={`text-sm ${color} ${mono ? 'tabular font-mono' : ''}`}>{value}</span>
    </div>
  );
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  const percent = Math.round(value * 100);
  const color = percent >= 80 ? 'text-emerald-600' : percent >= 60 ? 'text-amber-600' : 'text-rose-500';
  return (
    <div className="p-3 rounded-xl bg-white border border-sand-200/70">
      <p className="text-[11px] text-ink-500">{label}</p>
      <p className={`stat-value text-xl tabular mt-0.5 ${color}`}>{percent}%</p>
      <div className="mt-2 h-1.5 bg-sand-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-ink-700 to-amber-500 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
