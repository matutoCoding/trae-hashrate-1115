import { useMemo } from 'react';
import type { Seat, Area, Booking, SeatType } from '@/types';
import { Crown, UserX, Wrench, Lock, Sparkles } from 'lucide-react';

interface SeatGridProps {
  area: Area;
  seats: Seat[];
  bookings: Booking[];
  date: string;
  startTime?: string;
  endTime?: string;
  selectedSeatIds?: string[];
  onSeatClick?: (seat: Seat) => void;
  highlightSelected?: boolean;
  availableOnly?: boolean;
}

const typeColors: Record<SeatType, { bg: string; border: string; label: string; text: string }> = {
  普通: { bg: 'bg-ink-50', border: 'border-ink-300', text: 'text-ink-700', label: '普' },
  靠窗: { bg: 'bg-sky-50', border: 'border-sky-300', text: 'text-sky-700', label: '窗' },
  静音: { bg: 'bg-violet-50', border: 'border-violet-300', text: 'text-violet-700', label: '静' },
  VIP: { bg: 'bg-amber-50', border: 'border-amber-400', text: 'text-amber-700', label: 'V' },
};

export default function SeatGrid({
  area,
  seats,
  bookings,
  date,
  startTime = '00:00',
  endTime = '23:59',
  selectedSeatIds = [],
  onSeatClick,
  highlightSelected = false,
}: SeatGridProps) {
  const { rows, cols, seatMap, occupiedMap } = useMemo(() => {
    const areaSeats = seats.filter(s => s.areaId === area.id);
    let maxRow = 0;
    let maxCol = 0;
    const seatMap = new Map<string, Seat>();
    areaSeats.forEach(s => {
      seatMap.set(`${s.row}-${s.col}`, s);
      maxRow = Math.max(maxRow, s.row);
      maxCol = Math.max(maxCol, s.col);
    });

    const occupiedMap = new Map<string, Booking[]>();
    areaSeats.forEach(s => {
      const conflicts = bookings.filter(
        b =>
          b.useDate === date &&
          b.seatIds.includes(s.id) &&
          b.status !== '已取消' &&
          isTimeOverlap(b.startTime, b.endTime, startTime, endTime),
      );
      if (conflicts.length > 0) occupiedMap.set(s.id, conflicts);
    });

    return { rows: maxRow, cols: maxCol, seatMap, occupiedMap };
  }, [area, seats, bookings, date, startTime, endTime]);

  const selectedSet = new Set(selectedSeatIds);

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-sand-50 to-white border border-sand-200/70">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: area.colorTag }}
            />
            <h4 className="font-serif text-base font-semibold text-ink-800">{area.name}</h4>
          </div>
          <p className="text-[11px] text-ink-500 mt-0.5 ml-4.5">{area.description}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <Legend color="bg-emerald-500/80" label="空闲" />
          <Legend color="bg-amber-500/80" label="占用" />
          <Legend color="bg-rose-400/80" label="停用" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {Array.from({ length: rows + 1 }).map((_, r) => (
          <div key={r} className="flex items-center justify-center gap-2">
            <span className="w-5 text-right text-[10px] text-ink-400 tabular">{r + 1}</span>
            {Array.from({ length: cols + 1 }).map((_, c) => {
              const seat = seatMap.get(`${r}-${c}`);
              if (!seat) {
                return <div key={c} className="w-12 h-11" />;
              }
              const isOccupied = occupiedMap.has(seat.id);
              const isDisabled = seat.status !== '启用' || (seat.isFixed && !!seat.fixedTenantId);
              const isSelected = selectedSet.has(seat.id);

              const style = typeColors[seat.type];
              let classes = `w-12 h-11 rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center relative transition-all duration-200 border-2 ${style.border} ${style.text}`;

              if (isDisabled) {
                classes += ' bg-sand-200/80 text-ink-400 border-sand-300 cursor-not-allowed opacity-70';
              } else if (isOccupied) {
                classes += ' bg-amber-500/80 text-white border-amber-600 shadow-soft';
              } else if (isSelected && highlightSelected) {
                classes += ' ring-4 ring-amber-400/40 ring-offset-2 border-amber-500 bg-amber-50 scale-105 shadow-gold animate-pulse-ring';
              } else {
                classes += ` ${style.bg} hover:scale-105 hover:shadow-soft cursor-pointer hover:-translate-y-0.5`;
                if (onSeatClick) classes += ' cursor-pointer';
              }

              return (
                <div
                  key={c}
                  className={classes}
                  onClick={() => !isDisabled && !isOccupied && onSeatClick?.(seat)}
                  title={buildTooltip(seat, isOccupied, occupiedMap)}
                >
                  <span className="leading-none">{seat.seatNumber.slice(-3)}</span>
                  <span className="text-[9px] opacity-80 mt-0.5 leading-none">
                    {style.label}
                  </span>
                  {seat.status === '维护' && (
                    <Wrench className="absolute -top-1 -right-1 w-3 h-3 text-rose-500 bg-white rounded-full p-0.5 shadow" />
                  )}
                  {seat.isFixed && seat.fixedTenantId && (
                    <Lock className="absolute -top-1 -right-1 w-3 h-3 text-amber-600 bg-white rounded-full p-0.5 shadow" />
                  )}
                  {seat.type === 'VIP' && !isOccupied && !isDisabled && (
                    <Crown className="absolute -top-1.5 -left-1 w-3.5 h-3.5 text-amber-500 drop-shadow-sm" />
                  )}
                  {isSelected && highlightSelected && (
                    <Sparkles className="absolute -bottom-1 -right-1 w-3 h-3 text-amber-500 animate-spin-slow" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-sand-200/60 grid grid-cols-4 gap-3 text-center">
        <MiniStat
          label="总座位"
          value={Array.from(seatMap.values()).length}
          className="text-ink-700"
        />
        <MiniStat
          label="空闲"
          value={Array.from(seatMap.values()).filter(s => s.status === '启用' && !(s.isFixed && s.fixedTenantId) && !occupiedMap.has(s.id)).length}
          className="text-emerald-600"
        />
        <MiniStat
          label="占用"
          value={occupiedMap.size}
          className="text-amber-600"
        />
        <MiniStat
          label="固定座"
          value={Array.from(seatMap.values()).filter(s => s.isFixed && s.fixedTenantId).length}
          className="text-violet-600"
        />
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-ink-500">
      <span className={`w-2.5 h-2.5 rounded-sm ${color}`} />
      {label}
    </span>
  );
}

function MiniStat({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div>
      <p className={`stat-value text-lg tabular ${className}`}>{value}</p>
      <p className="text-[10px] text-ink-500 mt-0.5">{label}</p>
    </div>
  );
}

function isTimeOverlap(s1: string, e1: string, s2: string, e2: string): boolean {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const a1 = toMin(s1);
  const a2 = toMin(e1);
  const b1 = toMin(s2);
  const b2 = toMin(e2);
  return a1 < b2 && b1 < a2;
}

function buildTooltip(seat: Seat, isOccupied: boolean, occupiedMap: Map<string, Booking[]>): string {
  const parts = [
    `座位：${seat.seatNumber}`,
    `类型：${seat.type}`,
    `状态：${seat.status}`,
  ];
  if (seat.isFixed && seat.fixedTenantId) {
    parts.push(`固定租户：${seat.fixedTenantName ?? '-'}`);
    if (seat.fixedExpireAt) parts.push(`到期：${seat.fixedExpireAt}`);
  }
  if (isOccupied) {
    const conf = occupiedMap.get(seat.id);
    if (conf && conf.length > 0) {
      parts.push(`占用学员：${conf[0].studentName}`);
      parts.push(`时段：${conf[0].startTime} - ${conf[0].endTime}`);
    }
  }
  parts.push(`历史使用：${seat.usageCount} 次`);
  return parts.join('\n');
}
