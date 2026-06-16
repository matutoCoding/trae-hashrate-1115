import type { FeeBreakdown, PricingRule, PricingTier } from '@/types';
import { isInPeakHours, isWeekend } from './time';

export interface FeeResult {
  tier: PricingTier;
  breakdown: FeeBreakdown;
  finalAmount: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateBookingFee(
  durationMin: number,
  date: string,
  startTime: string,
  rule: PricingRule,
  discount = 0,
): FeeResult {
  let tier: PricingTier = '正常计费';
  const memoParts: string[] = [];

  let chargeMinutes = durationMin;
  if (durationMin <= rule.baseMinutes) {
    tier = '起步价';
    chargeMinutes = rule.baseMinutes;
    memoParts.push(`时长 ${durationMin} 分钟 ≤ 起步时长 ${rule.baseMinutes} 分钟，按起步价收取`);
  } else if (durationMin >= rule.capMinutes) {
    tier = '封顶价';
    chargeMinutes = rule.capMinutes;
    memoParts.push(`时长 ${durationMin} 分钟 ≥ 封顶时长 ${rule.capMinutes} 分钟，按封顶价收取`);
  } else {
    const units = Math.ceil((durationMin - rule.baseMinutes) / rule.chargeUnitMinutes);
    chargeMinutes = rule.baseMinutes + units * rule.chargeUnitMinutes;
    memoParts.push(
      `计费粒度 ${rule.chargeUnitMinutes} 分钟，计费时长折算为 ${chargeMinutes} 分钟`,
    );
  }

  const basePrice = rule.basePrice;
  const hourlyUnits = (chargeMinutes - rule.baseMinutes) / 60;
  const hourlyAmount = Math.max(0, round2(hourlyUnits * rule.hourlyRate));

  let subtotal: number;
  let capSaved: number | undefined;

  if (tier === '起步价') {
    subtotal = basePrice;
  } else if (tier === '封顶价') {
    const fullAmount = basePrice + hourlyAmount;
    subtotal = rule.capPrice;
    capSaved = round2(fullAmount - rule.capPrice);
    memoParts.push(`封顶优惠 -¥${capSaved.toFixed(2)}`);
  } else {
    subtotal = round2(basePrice + hourlyAmount);
  }

  const peakApplied = isInPeakHours(startTime, rule.peakHours);
  const peakSurchargeAmount = peakApplied ? round2(subtotal * (rule.peakSurcharge - 1)) : 0;
  if (peakApplied) memoParts.push(`高峰时段溢价 +¥${peakSurchargeAmount.toFixed(2)}`);

  const weekendApplied = isWeekend(date);
  const weekendSurchargeAmount = weekendApplied ? round2(subtotal * (rule.weekendSurcharge - 1)) : 0;
  if (weekendApplied) memoParts.push(`周末加价 +¥${weekendSurchargeAmount.toFixed(2)}`);

  const beforeDiscount = round2(subtotal + peakSurchargeAmount + weekendSurchargeAmount);
  const discountAmount = round2(beforeDiscount * discount);
  if (discount > 0) memoParts.push(`优惠折扣 -¥${discountAmount.toFixed(2)}`);

  const finalAmount = Math.max(0, round2(beforeDiscount - discountAmount));

  const breakdown: FeeBreakdown = {
    durationMinutes: durationMin,
    chargeMinutes,
    tier,
    basePrice,
    hourlyAmount,
    capSaved,
    peakSurchargeAmount,
    peakApplied,
    weekendSurchargeAmount,
    weekendApplied,
    subtotal,
    discountAmount,
    finalAmount,
    memo: memoParts.join('；'),
  };

  return { tier, breakdown, finalAmount };
}

export function applyBoundaryGrace(
  originalMinutes: number,
  exceededMinutes: number,
  graceMinutes: number,
): number {
  if (exceededMinutes <= 0) return originalMinutes;
  if (exceededMinutes <= graceMinutes) {
    return originalMinutes;
  }
  if (exceededMinutes <= graceMinutes + 15) {
    return originalMinutes + 30;
  }
  return originalMinutes + Math.ceil(exceededMinutes / 60) * 60;
}
