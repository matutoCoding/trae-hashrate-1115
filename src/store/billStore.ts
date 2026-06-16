import { create } from 'zustand';
import type { Bill, BillStatus, PayMethod, PricingTier, FeeBreakdown } from '@/types';
import { readStore, writeStore } from '@/utils/storage';
import { seedBills } from '@/utils/seed';
import { calculateBookingFee } from '@/utils/pricing';
import { genId, todayStr } from '@/utils/time';

interface BillState {
  bills: Bill[];
  initialized: boolean;
  init: (bookings: any[], areas: any[], seats: any[], rule: any) => void;
  createBillFromBooking: (params: {
    bookingId: string;
    studentId: string;
    studentName: string;
    seatIds: string[];
    seats: any[];
    areas: any[];
    useDate: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    rule: any;
    isFixedMonthly?: boolean;
    monthlyPrice?: number;
  }) => Bill;
  updateBillStatus: (id: string, status: BillStatus, payMethod?: PayMethod) => void;
  refundBill: (id: string, reason?: string) => void;
  getBillById: (id: string) => Bill | undefined;
  getBillsByDateRange: (startDate: string, endDate: string) => Bill[];
  getStatistics: () => {
    todayRevenue: number;
    monthRevenue: number;
    totalBills: number;
    pendingBills: number;
  };
}

const K_BILLS = 'bills';
const K_INIT = 'bill_init_v1';

export const useBillStore = create<BillState>((set, get) => ({
  bills: [],
  initialized: false,

  init: (bookings, areas, seats, rule) => {
    if (get().initialized) return;
    const inited = readStore<boolean>(K_INIT, false);
    if (!inited) {
      const bills = seedBills(bookings, areas, seats, rule);
      writeStore(K_BILLS, bills);
      writeStore(K_INIT, true);
      set({ bills, initialized: true });
    } else {
      const bills = readStore<Bill[]>(K_BILLS, []);
      set({ bills, initialized: true });
    }
  },

  createBillFromBooking: (params) => {
    let finalAmount = 0;
    let tier: PricingTier = '正常计费';
    let breakdown: FeeBreakdown;

    if (params.isFixedMonthly) {
      const price = params.monthlyPrice ?? 688;
      finalAmount = price;
      tier = '正常计费';
      breakdown = {
        durationMinutes: params.durationMinutes,
        chargeMinutes: params.durationMinutes,
        tier,
        basePrice: price,
        hourlyAmount: 0,
        peakSurchargeAmount: 0,
        peakApplied: false,
        weekendSurchargeAmount: 0,
        weekendApplied: false,
        subtotal: price,
        discountAmount: 0,
        finalAmount: price,
        memo: '固定座月租费用',
      };
    } else {
      const fee = calculateBookingFee(
        params.durationMinutes,
        params.useDate,
        params.startTime,
        params.rule,
      );
      tier = fee.tier;
      breakdown = fee.breakdown;
      finalAmount = fee.finalAmount * params.seatIds.length;
    }

    const seatAreaMap = new Map(
      params.seats.map((s: any) => [s.id, params.areas.find((a: any) => a.id === s.areaId)]),
    );
    const seatsInfo = params.seatIds.map((sid) => {
      const s = params.seats.find((x: any) => x.id === sid);
      const area = seatAreaMap.get(sid);
      return {
        seatNumber: s.seatNumber,
        areaName: area?.name ?? '未知',
        type: s.type,
      };
    });

    const bill: Bill = {
      id: genId('bl_'),
      bookingId: params.bookingId,
      studentId: params.studentId,
      studentName: params.studentName,
      baseAmount: breakdown.subtotal * params.seatIds.length,
      premiumAmount: (breakdown.peakSurchargeAmount + breakdown.weekendSurchargeAmount) * params.seatIds.length,
      discountAmount: breakdown.discountAmount * params.seatIds.length,
      finalAmount: Math.round(finalAmount * 100) / 100,
      pricingTier: tier,
      breakdown,
      status: '待付',
      seatsInfo,
      useDate: params.useDate,
      startTime: params.startTime,
      endTime: params.endTime,
      durationMinutes: params.durationMinutes,
      isFixedMonthly: params.isFixedMonthly,
      createdAt: new Date().toISOString(),
    };

    const bills = [bill, ...get().bills];
    writeStore(K_BILLS, bills);
    set({ bills });
    return bill;
  },

  updateBillStatus: (id, status, payMethod) => {
    const bills = get().bills.map(b =>
      b.id === id
        ? {
          ...b,
          status,
          payMethod: payMethod ?? b.payMethod,
          paidAt: status === '已付' ? new Date().toISOString() : b.paidAt,
        }
        : b,
    );
    writeStore(K_BILLS, bills);
    set({ bills });
  },

  refundBill: (id) => {
    const bills = get().bills.map(b =>
      b.id === id ? { ...b, status: '已退' as BillStatus } : b,
    );
    writeStore(K_BILLS, bills);
    set({ bills });
  },

  getBillById: (id) => {
    return get().bills.find(b => b.id === id);
  },

  getBillsByDateRange: (startDate, endDate) => {
    return get().bills.filter(b => b.useDate >= startDate && b.useDate <= endDate);
  },

  getStatistics: () => {
    const bills = get().bills;
    const today = todayStr();
    const now = new Date();
    const y = now.getFullYear();
    const m = (now.getMonth() + 1).toString().padStart(2, '0');
    const monthPrefix = `${y}-${m}`;
    const todayRevenue = bills
      .filter(b => b.useDate === today && (b.status === '已付' || b.status === '待付'))
      .reduce((s, b) => s + b.finalAmount, 0);
    const monthRevenue = bills
      .filter(b => b.useDate.startsWith(monthPrefix) && b.status !== '已退')
      .reduce((s, b) => s + b.finalAmount, 0);
    const totalBills = bills.filter(b => b.status !== '已退').length;
    const pendingBills = bills.filter(b => b.status === '待付').length;
    return {
      todayRevenue: Math.round(todayRevenue * 100) / 100,
      monthRevenue: Math.round(monthRevenue * 100) / 100,
      totalBills,
      pendingBills,
    };
  },
}));
