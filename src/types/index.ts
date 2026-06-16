export type ID = string;

export type SeatType = '普通' | '靠窗' | '静音' | 'VIP';
export type SeatStatus = '启用' | '停用' | '维护';
export type BookingMode = 'AUTO' | 'MANUAL';
export type BookingStatus = '预订中' | '进行中' | '已完成' | '已取消';
export type BillStatus = '待付' | '已付' | '已退';
export type PricingTier = '起步价' | '正常计费' | '封顶价';
export type PayMethod = '微信' | '支付宝' | '现金' | '会员卡';

export interface Area {
  id: ID;
  name: string;
  description: string;
  priority: number;
  colorTag: string;
  createdAt: string;
}

export interface Seat {
  id: ID;
  seatNumber: string;
  areaId: ID;
  type: SeatType;
  status: SeatStatus;
  row: number;
  col: number;
  isFixed: boolean;
  fixedTenantId?: ID;
  fixedTenantName?: string;
  fixedExpireAt?: string;
  usageCount: number;
  createdAt: string;
}

export interface Student {
  id: ID;
  name: string;
  phone: string;
  memberType: '普通' | '月卡' | '季卡' | '年卡';
  totalHours: number;
  createdAt: string;
}

export interface Booking {
  id: ID;
  studentId: ID;
  studentName: string;
  studentPhone: string;
  seatIds: ID[];
  mode: BookingMode;
  useDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status: BookingStatus;
  allocationReason: string;
  isFixedMonthly?: boolean;
  createdAt: string;
}

export interface PeakHour {
  start: string;
  end: string;
}

export interface PricingRule {
  id: ID;
  isActive: boolean;
  basePrice: number;
  baseMinutes: number;
  hourlyRate: number;
  chargeUnitMinutes: number;
  capPrice: number;
  capMinutes: number;
  peakSurcharge: number;
  peakHours: PeakHour[];
  weekendSurcharge: number;
  monthlyFixedPrice: number;
  boundaryGraceMinutes: number;
  updatedAt: string;
}

export interface FeeBreakdown {
  durationMinutes: number;
  chargeMinutes: number;
  tier: PricingTier;
  basePrice: number;
  hourlyAmount: number;
  capSaved?: number;
  peakSurchargeAmount: number;
  peakApplied: boolean;
  weekendSurchargeAmount: number;
  weekendApplied: boolean;
  subtotal: number;
  discountAmount: number;
  finalAmount: number;
  memo: string;
}

export interface Bill {
  id: ID;
  bookingId: ID;
  studentId: ID;
  studentName: string;
  baseAmount: number;
  premiumAmount: number;
  discountAmount: number;
  finalAmount: number;
  pricingTier: PricingTier;
  breakdown: FeeBreakdown;
  status: BillStatus;
  payMethod?: PayMethod;
  paidAt?: string;
  seatsInfo: { seatNumber: string; areaName: string; type: SeatType }[];
  useDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  isFixedMonthly?: boolean;
  createdAt: string;
}

export interface AllocationInput {
  date: string;
  startTime: string;
  endTime: string;
  count: number;
  preferences?: {
    areaIds?: ID[];
    seatTypes?: SeatType[];
    prioritizeContiguous?: boolean;
    allowCrossArea?: boolean;
  };
}

export interface AllocationResult {
  seatIds: ID[];
  score: number;
  reason: string;
  contiguous: boolean;
  areaName: string;
  details: {
    contiguousScore: number;
    areaBalanceScore: number;
    seatBalanceScore: number;
    typePreferenceScore: number;
  };
}

export interface DailyTrendItem {
  date: string;
  revenue: number;
  utilization: number;
}
