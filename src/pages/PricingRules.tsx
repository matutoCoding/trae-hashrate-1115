import { useState, useMemo } from 'react';
import { usePricingStore } from '@/store/pricingStore';
import { calculateBookingFee, applyBoundaryGrace } from '@/utils/pricing';
import type { PeakHour } from '@/types';
import {
  Settings2,
  Clock,
  TrendingUp,
  CalendarDays,
  Crown,
  ShieldAlert,
  Save,
  RotateCcw,
  Plus,
  X,
  CheckCircle2,
  Info,
} from 'lucide-react';

const PREVIEW_SCENARIOS = [
  { label: '短暂学习 30min', min: 30, date: '2025-01-15', start: '14:00' },
  { label: '标准半天 3h', min: 180, date: '2025-01-15', start: '14:00' },
  { label: '高峰时段 2h', min: 120, date: '2025-01-15', start: '19:00' },
  { label: '周末全天 8h', min: 480, date: '2025-01-18', start: '10:00' },
  { label: '超长学习 10h', min: 600, date: '2025-01-15', start: '09:00' },
  { label: '轻微超时 5min', min: 65, date: '2025-01-15', start: '14:00' },
];

function NumberInput({
  label,
  value,
  onChange,
  suffix,
  min = 0,
  max = 9999,
  step = 1,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <input
          type="number"
          className="input pr-16"
          value={value}
          step={step}
          min={min}
          max={max}
          onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
        />
        {suffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-400 font-mono">
            {suffix}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

function RangeSlider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  displayUnit,
  displayMap,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  displayUnit?: string;
  displayMap?: (v: number) => string;
}) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink-700">{label}</span>
        <span className="chip bg-amber-50 text-amber-700 border-amber-200 font-mono">
          {displayMap ? displayMap(value) : `${value}${displayUnit || ''}`}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-sand-100">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-ink-600 to-amber-500"
          style={{ width: `${percent}%` }}
        />
        <input
          type="range"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-2 border-ink-600 shadow-soft pointer-events-none"
          style={{ left: `calc(${percent}% - 10px)` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-ink-400 font-mono">
        <span>{min}{displayUnit || ''}</span>
        <span>{max}{displayUnit || ''}</span>
      </div>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: any;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card overflow-hidden animate-stagger">
      <div className="card-header !pb-0">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-ink-600 to-ink-700 flex items-center justify-center text-amber-400 shadow-soft shrink-0">
            <Icon size={20} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-ink-800 font-serif">{title}</h3>
            {subtitle && <p className="text-sm text-ink-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>
      </div>
      <div className="p-6 pt-4 space-y-5">{children}</div>
    </div>
  );
}

export default function PricingRules() {
  const { rule, updateRule, setPeakHours, reset } = usePricingStore();
  const [local, setLocal] = useState(rule);
  const [saved, setSaved] = useState(false);

  const previews = useMemo(() => {
    return PREVIEW_SCENARIOS.map((s) => {
      const grace = applyBoundaryGrace(s.min, s.min - 60, local.boundaryGraceMinutes);
      const fee = calculateBookingFee(grace, s.date, s.start, local);
      return { ...s, grace, fee };
    });
  }, [local]);

  function save() {
    updateRule({
      basePrice: local.basePrice,
      baseMinutes: local.baseMinutes,
      hourlyRate: local.hourlyRate,
      chargeUnitMinutes: local.chargeUnitMinutes,
      capPrice: local.capPrice,
      capMinutes: local.capMinutes,
      peakSurcharge: local.peakSurcharge,
      weekendSurcharge: local.weekendSurcharge,
      monthlyFixedPrice: local.monthlyFixedPrice,
      boundaryGraceMinutes: local.boundaryGraceMinutes,
    });
    setPeakHours(local.peakHours);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function resetAll() {
    reset();
    setLocal({ ...rule, ...usePricingStore.getState().rule });
  }

  function addPeakHour() {
    setLocal({
      ...local,
      peakHours: [...local.peakHours, { start: '18:00', end: '22:00' }],
    });
  }

  function updatePeakHour(idx: number, field: 'start' | 'end', v: string) {
    const nh = [...local.peakHours];
    nh[idx] = { ...nh[idx], [field]: v };
    setLocal({ ...local, peakHours: nh });
  }

  function removePeakHour(idx: number) {
    setLocal({ ...local, peakHours: local.peakHours.filter((_, i) => i !== idx) });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 font-serif">计费规则配置</h1>
          <p className="text-ink-500 mt-1 text-sm">
            设置起步价、封顶价、时段溢价等核心参数，实时预览计费效果
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={resetAll}
            className="btn-secondary flex items-center gap-2"
          >
            <RotateCcw size={16} /> 恢复默认
          </button>
          <button onClick={save} className="btn-primary flex items-center gap-2">
            {saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
            {saved ? '已保存' : '保存配置'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard
          icon={Clock}
          title="阶梯计费核心"
          subtitle="三档阶梯：起步价 → 正常计费 → 封顶价"
        >
          <div className="grid grid-cols-2 gap-4">
            <NumberInput
              label="起步价格"
              value={local.basePrice}
              suffix="元"
              step={0.5}
              min={0}
              max={100}
              onChange={(v) => setLocal({ ...local, basePrice: v })}
            />
            <NumberInput
              label="起步时长"
              value={local.baseMinutes}
              suffix="分钟"
              min={15}
              max={180}
              step={15}
              onChange={(v) => setLocal({ ...local, baseMinutes: v })}
            />
          </div>

          <RangeSlider
            label="每小时费率"
            value={local.hourlyRate}
            min={1}
            max={20}
            step={0.5}
            displayUnit="元/时"
            onChange={(v) => setLocal({ ...local, hourlyRate: v })}
          />

          <NumberInput
            label="计费粒度"
            value={local.chargeUnitMinutes}
            suffix="分钟"
            min={5}
            max={60}
            step={5}
            hint="超过起步时长后按此粒度向上进位"
            onChange={(v) => setLocal({ ...local, chargeUnitMinutes: v })}
          />

          <div className="h-px bg-gradient-to-r from-transparent via-sand-200 to-transparent" />

          <div className="grid grid-cols-2 gap-4">
            <NumberInput
              label="封顶价格"
              value={local.capPrice}
              suffix="元"
              step={1}
              min={10}
              max={300}
              onChange={(v) => setLocal({ ...local, capPrice: v })}
            />
            <NumberInput
              label="封顶时长"
              value={local.capMinutes}
              suffix="分钟"
              min={120}
              max={720}
              step={30}
              onChange={(v) => setLocal({ ...local, capMinutes: v })}
            />
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-sand-50 to-amber-50 border border-amber-100">
            <div className="flex items-start gap-2 text-sm">
              <Info size={16} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="text-ink-600 space-y-1">
                <p>
                  示例：起步¥{local.basePrice}/{local.baseMinutes}分钟 + ¥{local.hourlyRate}/时
                  → 封顶¥{local.capPrice}/{Math.round(local.capMinutes / 60)}小时
                </p>
                <p className="text-ink-500 text-xs">
                  坐满{Math.round(local.capMinutes / 60)}小时以上只收封顶价，学习越久越划算
                </p>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={TrendingUp}
          title="时段与周末溢价"
          subtitle="高峰时段、周末自动加价"
        >
          <RangeSlider
            label="高峰时段系数"
            value={local.peakSurcharge}
            min={1}
            max={2}
            step={0.05}
            displayMap={(v) => `${(v * 100).toFixed(0)}%`}
            onChange={(v) => setLocal({ ...local, peakSurcharge: v })}
          />

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label !mb-0">高峰时段配置</label>
              <button
                onClick={addPeakHour}
                className="text-xs px-3 py-1 rounded-lg bg-ink-50 text-ink-600 hover:bg-ink-100 transition flex items-center gap-1"
              >
                <Plus size={12} /> 添加时段
              </button>
            </div>
            <div className="space-y-2">
              {local.peakHours.length === 0 && (
                <div className="text-sm text-ink-400 p-4 rounded-xl bg-sand-50 border border-dashed border-sand-200 text-center">
                  暂无高峰时段配置
                </div>
              )}
              {local.peakHours.map((ph: PeakHour, idx: number) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2 rounded-xl bg-sand-50 border border-sand-200"
                >
                  <span className="text-xs text-ink-500 font-mono w-4">#{idx + 1}</span>
                  <input
                    type="time"
                    className="input !py-1.5 !text-sm flex-1"
                    value={ph.start}
                    onChange={(e) => updatePeakHour(idx, 'start', e.target.value)}
                  />
                  <span className="text-ink-400 text-sm">至</span>
                  <input
                    type="time"
                    className="input !py-1.5 !text-sm flex-1"
                    value={ph.end}
                    onChange={(e) => updatePeakHour(idx, 'end', e.target.value)}
                  />
                  <button
                    onClick={() => removePeakHour(idx)}
                    className="w-8 h-8 rounded-lg text-red-500 hover:bg-red-50 transition"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-sand-200 to-transparent" />

          <RangeSlider
            label="周末加价系数"
            value={local.weekendSurcharge}
            min={1}
            max={1.8}
            step={0.05}
            displayMap={(v) => `${(v * 100).toFixed(0)}%`}
            onChange={(v) => setLocal({ ...local, weekendSurcharge: v })}
          />
        </SectionCard>

        <SectionCard
          icon={Crown}
          title="固定座月租"
          subtitle="专属座位包月价格配置"
        >
          <div className="grid grid-cols-2 gap-4">
            <NumberInput
              label="月租金"
              value={local.monthlyFixedPrice}
              suffix="元/月"
              min={200}
              max={3000}
              step={50}
              onChange={(v) => setLocal({ ...local, monthlyFixedPrice: v })}
            />
            <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 flex flex-col justify-center">
              <span className="text-xs text-amber-700 font-medium">日均成本</span>
              <span className="text-2xl font-bold text-amber-800 font-mono mt-0.5">
                ¥{(local.monthlyFixedPrice / 30).toFixed(1)}
              </span>
              <span className="text-[11px] text-amber-600 mt-0.5">按30天计算</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-sand-50 border border-sand-200">
              <div className="text-[11px] text-ink-500">vs 按天封顶</div>
              <div className="text-sm font-bold text-ink-700 font-mono mt-1">
                ¥{(local.capPrice * 30).toFixed(0)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-ink-50 border border-ink-200">
              <div className="text-[11px] text-ink-500">月租节省</div>
              <div className="text-sm font-bold text-emerald-600 font-mono mt-1">
                ¥{(local.capPrice * 30 - local.monthlyFixedPrice).toFixed(0)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
              <div className="text-[11px] text-ink-500">节省比例</div>
              <div className="text-sm font-bold text-amber-700 font-mono mt-1">
                {Math.max(0, Math.round((1 - local.monthlyFixedPrice / (local.capPrice * 30)) * 100))}%
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={ShieldAlert}
          title="边界宽限策略"
          subtitle="超时不超过宽限不额外收费，人性化处理"
        >
          <RangeSlider
            label="免费宽限时间"
            value={local.boundaryGraceMinutes}
            min={0}
            max={30}
            step={5}
            displayUnit="分钟"
            onChange={(v) => setLocal({ ...local, boundaryGraceMinutes: v })}
          />

          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <div>
                <span className="font-medium text-emerald-800">≤ {local.boundaryGraceMinutes}分钟</span>
                <span className="text-emerald-700 ml-2">超时不额外计费</span>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-100">
              <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
              <div>
                <span className="font-medium text-amber-800">
                  {local.boundaryGraceMinutes + 1} ~ {local.boundaryGraceMinutes + 15}分钟
                </span>
                <span className="text-amber-700 ml-2">加收30分钟费用</span>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-100">
              <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <div>
                <span className="font-medium text-rose-800">
                  &gt; {local.boundaryGraceMinutes + 15}分钟
                </span>
                <span className="text-rose-700 ml-2">按小时向上进位</span>
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="card animate-stagger">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-soft">
              <Settings2 size={20} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-ink-800 font-serif">计费效果实时预览</h3>
              <p className="text-sm text-ink-500">基于当前配置模拟6种典型场景</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="overflow-hidden rounded-xl border border-sand-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-ink-700 to-ink-800 text-white">
                  <th className="text-left px-4 py-3 font-medium">场景</th>
                  <th className="text-center px-4 py-3 font-medium">时长</th>
                  <th className="text-center px-4 py-3 font-medium">时间</th>
                  <th className="text-center px-4 py-3 font-medium">计费档</th>
                  <th className="text-right px-4 py-3 font-medium">基础</th>
                  <th className="text-right px-4 py-3 font-medium">溢价</th>
                  <th className="text-right px-4 py-3 font-medium">封顶优惠</th>
                  <th className="text-right px-4 py-3 font-medium w-28">应付</th>
                </tr>
              </thead>
              <tbody>
                {previews.map((p, i) => {
                  const tierColor: Record<string, string> = {
                    起步价: 'bg-sky-100 text-sky-700',
                    正常计费: 'bg-ink-100 text-ink-700',
                    封顶价: 'bg-amber-100 text-amber-700',
                  };
                  return (
                    <tr
                      key={i}
                      className="border-t border-sand-100 hover:bg-sand-50 transition"
                    >
                      <td className="px-4 py-3 font-medium text-ink-700">{p.label}</td>
                      <td className="px-4 py-3 text-center font-mono text-ink-600">
                        {p.min}min
                        {p.grace !== p.min && (
                          <span className="text-emerald-600 text-xs ml-1">
                            →{p.grace}min
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-ink-600">
                        <span className="text-xs">
                          {p.start} · {['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(p.date).getDay()]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`badge ${tierColor[p.fee.tier]}`}>
                          {p.fee.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-ink-600">
                        ¥{p.fee.breakdown.subtotal.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-rose-600">
                        {(p.fee.breakdown.peakSurchargeAmount + p.fee.breakdown.weekendSurchargeAmount) > 0
                          ? `+¥${(p.fee.breakdown.peakSurchargeAmount + p.fee.breakdown.weekendSurchargeAmount).toFixed(2)}`
                          : <span className="text-ink-300">—</span>
                        }
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-600">
                        {p.fee.breakdown.capSaved
                          ? `-¥${p.fee.breakdown.capSaved.toFixed(2)}`
                          : <span className="text-ink-300">—</span>
                        }
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-lg font-bold font-mono text-ink-800">
                          ¥{p.fee.finalAmount.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {previews[3].fee.breakdown.memo && (
            <div className="mt-4 p-4 rounded-xl bg-sand-50 border border-sand-200">
              <div className="text-xs font-medium text-ink-500 mb-1.5 flex items-center gap-1">
                <CalendarDays size={12} /> 费用分解示例（周末全天8h）：
              </div>
              <p className="text-sm text-ink-600 leading-relaxed">
                {previews[3].fee.breakdown.memo}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
