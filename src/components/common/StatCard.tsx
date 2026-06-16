import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface StatCardProps {
  icon?: any;
  label?: string;
  value?: string | number;
  prefix?: string;
  suffix?: string;
  title?: string;
  subText?: string;
  trend?: string | { direction?: 'up' | 'down'; text: string };
  trendUp?: boolean;
  gradient?: string;
  accent?: string;
  delay?: number;
}

const accentMap: Record<string, string> = {
  ink: 'from-ink-700 to-ink-800',
  amber: 'from-amber-400 to-amber-500',
  green: 'from-emerald-500 to-teal-600',
  red: 'from-rose-500 to-red-600',
};

export default function StatCard(props: StatCardProps) {
  const {
    icon: Icon,
    label,
    value,
    prefix = '',
    suffix = '',
    title,
    subText,
    trend,
    trendUp,
    gradient,
    accent,
    delay = 0,
  } = props;

  const finalGradient = gradient || (accent ? accentMap[accent] : undefined) || 'from-ink-600 to-ink-800';
  const displayTitle = label || title || '';

  let trendText = '';
  let trendDir: 'up' | 'down' | undefined;
  if (typeof trend === 'string') {
    trendText = trend;
    trendDir = trendUp === false ? 'down' : 'up';
  } else if (trend && typeof trend === 'object') {
    trendText = trend.text;
    trendDir = trend.direction || (trendUp === false ? 'down' : 'up');
  }

  return (
    <div
      className="card p-5 relative overflow-hidden hover:shadow-lift transition-all duration-300 animate-stagger"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div
        className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${finalGradient}`}
      />
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-ink-500 tracking-wider font-medium">{displayTitle}</p>
          <div className="flex items-baseline gap-1 mt-2.5">
            {prefix && <span className="text-sm font-medium text-ink-500 font-mono">{prefix}</span>}
            <p className="text-2xl font-bold font-mono text-ink-800 tracking-tight truncate">{value}</p>
            {suffix && <span className="text-xs text-ink-500 font-medium">{suffix}</span>}
          </div>
          {subText && (
            <p className="text-[11px] text-ink-400 mt-1">{subText}</p>
          )}
        </div>
        <div
          className={`w-11 h-11 rounded-xl bg-gradient-to-br ${finalGradient} text-white flex items-center justify-center shadow-soft shrink-0 ml-4`}
        >
          {Icon && (
            React.isValidElement(Icon)
              ? Icon
              : React.createElement(Icon, { className: 'w-5 h-5', strokeWidth: 1.9 })
          )}
        </div>
      </div>
      {trendText && (
        <div className={`mt-3 inline-flex items-center gap-1 chip text-xs ${
          trendDir === 'down'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
        }`}>
          {trendDir === 'down'
            ? <ArrowDownRight size={12} className="shrink-0" />
            : <ArrowUpRight size={12} className="shrink-0" />
          }
          <span className="font-medium truncate">{trendText}</span>
        </div>
      )}
    </div>
  );
}
