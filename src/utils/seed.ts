import type { Area, Seat, Booking, Bill, PricingRule, Student } from '@/types';
import { addDays, todayStr, formatDate, genId, addMonths } from './time';
import { calculateBookingFee } from './pricing';

const areaColors = ['#1d4e3e', '#c9a961', '#785529', '#548468', '#315542'];

export function seedAreas(): Area[] {
  const names = [
    { name: 'A区·安静自习区', desc: '核心学习区域，环境安静，适合专注阅读' },
    { name: 'B区·靠窗景观区', desc: '临窗座位，自然光充足，视野开阔' },
    { name: 'C区·沉浸静音区', desc: '全封闭静音舱，高度专注，极致私密' },
    { name: 'D区·VIP研讨区', desc: '带隔断的VIP专属位，可小声交流讨论' },
  ];
  return names.map((n, i) => ({
    id: 'area_' + (i + 1),
    name: n.name,
    description: n.desc,
    priority: i + 1,
    colorTag: areaColors[i % areaColors.length],
    createdAt: new Date().toISOString(),
  }));
}

const SEAT_TYPES = ['普通', '靠窗', '静音', 'VIP'] as const;

export function seedSeats(areas: Area[]): Seat[] {
  const seats: Seat[] = [];
  const areaPlans: Record<string, { rows: number; cols: number; defaultType: typeof SEAT_TYPES[number] }> = {
    area_1: { rows: 4, cols: 6, defaultType: '普通' },
    area_2: { rows: 3, cols: 5, defaultType: '靠窗' },
    area_3: { rows: 3, cols: 4, defaultType: '静音' },
    area_4: { rows: 2, cols: 3, defaultType: 'VIP' },
  };
  let idx = 1;
  areas.forEach(area => {
    const plan = areaPlans[area.id] || { rows: 3, cols: 4, defaultType: '普通' as const };
    for (let r = 0; r < plan.rows; r++) {
      for (let c = 0; c < plan.cols; c++) {
        const isFixed = area.id === 'area_4' && (r === 0 && c <= 1);
        seats.push({
          id: 'seat_' + idx,
          seatNumber: area.name.charAt(0) + String(idx).padStart(3, '0'),
          areaId: area.id,
          type: plan.defaultType,
          status: (idx % 37 === 0 ? '维护' : '启用'),
          row: r,
          col: c,
          isFixed,
          fixedTenantId: isFixed ? 'stu_fix_' + idx : undefined,
          fixedTenantName: isFixed ? `固定租户${idx}` : undefined,
          fixedExpireAt: isFixed ? addMonths(todayStr(), 1) : undefined,
          usageCount: Math.floor(Math.random() * 60),
          createdAt: new Date().toISOString(),
        });
        idx++;
      }
    }
  });
  return seats;
}

export function seedStudents(): Student[] {
  const names = ['张思远', '李雅婷', '王浩然', '陈雨桐', '刘子墨', '赵晓彤', '孙启明', '周佳宁',
    '吴梓萱', '郑俊熙', '冯婉清', '许文博', '朱梦瑶', '何俊杰', '苏菲菲', '韩旭阳'];
  const memberTypes: Student['memberType'][] = ['普通', '月卡', '季卡', '年卡'];
  return names.map((n, i) => ({
    id: 'stu_' + (i + 1),
    name: n,
    phone: '138' + String(10000000 + Math.floor(Math.random() * 89999999)),
    memberType: memberTypes[i % memberTypes.length],
    totalHours: Math.floor(Math.random() * 300) + 20,
    createdAt: new Date(Date.now() - i * 86400000 * 7).toISOString(),
  }));
}

export function seedPricingRule(): PricingRule {
  return {
    id: 'rule_default',
    isActive: true,
    basePrice: 8,
    baseMinutes: 60,
    hourlyRate: 6,
    chargeUnitMinutes: 30,
    capPrice: 38,
    capMinutes: 480,
    peakSurcharge: 1.2,
    peakHours: [
      { start: '18:00', end: '22:00' },
    ],
    weekendSurcharge: 1.1,
    monthlyFixedPrice: 688,
    boundaryGraceMinutes: 15,
    updatedAt: new Date().toISOString(),
  };
}

export function seedBookings(seats: Seat[], students: Student[]): Booking[] {
  const bookings: Booking[] = [];
  const activeSeats = seats.filter(s => s.status === '启用' && !(s.isFixed && s.fixedTenantId));
  const today = todayStr();

  const scenarios: { dateOffset: number; start: string; end: string; count: number; status: Booking['status'] }[] = [
    { dateOffset: -3, start: '09:00', end: '12:00', count: 2, status: '已完成' },
    { dateOffset: -3, start: '14:00', end: '17:30', count: 1, status: '已完成' },
    { dateOffset: -2, start: '10:00', end: '16:00', count: 3, status: '已完成' },
    { dateOffset: -2, start: '18:00', end: '22:00', count: 4, status: '已完成' },
    { dateOffset: -1, start: '08:30', end: '11:30', count: 2, status: '已完成' },
    { dateOffset: -1, start: '13:00', end: '21:00', count: 1, status: '已完成' },
    { dateOffset: 0, start: '09:30', end: '12:30', count: 2, status: '进行中' },
    { dateOffset: 0, start: '14:00', end: '18:00', count: 3, status: '预订中' },
    { dateOffset: 0, start: '19:00', end: '22:00', count: 4, status: '预订中' },
    { dateOffset: 1, start: '10:00', end: '17:00', count: 2, status: '预订中' },
    { dateOffset: 1, start: '15:00', end: '20:00', count: 5, status: '预订中' },
  ];

  let used: Record<string, boolean> = {};

  scenarios.forEach((sc, i) => {
    const date = addDays(today, sc.dateOffset);
    const duration = (parseInt(sc.end.split(':')[0]) * 60 + parseInt(sc.end.split(':')[1]))
      - (parseInt(sc.start.split(':')[0]) * 60 + parseInt(sc.start.split(':')[1]));
    const stu = students[i % students.length];

    let picked: Seat[] = [];
    let lastArea = '';
    for (const s of activeSeats) {
      if (picked.length >= sc.count) break;
      const key = `${date}-${sc.start}-${sc.end}-${s.id}`;
      if (used[key]) continue;
      if (picked.length === 0) {
        picked.push(s);
        lastArea = s.areaId;
      } else if (s.areaId === lastArea) {
        picked.push(s);
      }
    }
    if (picked.length < sc.count) {
      for (const s of activeSeats) {
        if (picked.length >= sc.count) break;
        const key = `${date}-${sc.start}-${sc.end}-${s.id}`;
        if (used[key] || picked.includes(s)) continue;
        picked.push(s);
      }
    }
    picked.forEach(s => { used[`${date}-${sc.start}-${sc.end}-${s.id}`] = true; });

    bookings.push({
      id: genId('bk_'),
      studentId: stu.id,
      studentName: stu.name,
      studentPhone: stu.phone,
      seatIds: picked.map(s => s.id),
      mode: i % 3 === 0 ? 'MANUAL' : 'AUTO',
      useDate: date,
      startTime: sc.start,
      endTime: sc.end,
      durationMinutes: duration,
      status: sc.status,
      allocationReason: i % 3 === 0
        ? '管理员手动指定座位'
        : `择优分配：${picked.length}人连续座位，区域均衡`,
      createdAt: new Date(Date.now() - sc.dateOffset * 86400000 - i * 3600000).toISOString(),
    });
  });

  return bookings;
}

export function seedBills(
  bookings: Booking[],
  areas: Area[],
  seats: Seat[],
  rule: PricingRule,
): Bill[] {
  const bills: Bill[] = [];

  const seatAreaMap = new Map(seats.map(s => [s.id, areas.find(a => a.id === s.areaId)]));

  bookings.forEach((bk, i) => {
    if (bk.status === '已取消') return;

    const perSeat = Math.ceil(bk.durationMinutes / bk.seatIds.length);
    const fee = calculateBookingFee(
      bk.durationMinutes,
      bk.useDate,
      bk.startTime,
      rule,
      i % 7 === 0 ? 0.1 : 0,
    );

    const seatsInfo = bk.seatIds.map(sid => {
      const s = seats.find(x => x.id === sid)!;
      const area = seatAreaMap.get(sid);
      return {
        seatNumber: s.seatNumber,
        areaName: area?.name ?? '未知',
        type: s.type,
      };
    });

    const totalFinal = fee.finalAmount * bk.seatIds.length;
    const totalBase = fee.breakdown.subtotal * bk.seatIds.length;
    const totalPremium = (fee.breakdown.peakSurchargeAmount + fee.breakdown.weekendSurchargeAmount) * bk.seatIds.length;
    const totalDiscount = fee.breakdown.discountAmount * bk.seatIds.length;

    const billPaid = bk.status === '已完成' || bk.status === '进行中';

    bills.push({
      id: genId('bl_'),
      bookingId: bk.id,
      studentId: bk.studentId,
      studentName: bk.studentName,
      baseAmount: Math.round(totalBase * 100) / 100,
      premiumAmount: Math.round(totalPremium * 100) / 100,
      discountAmount: Math.round(totalDiscount * 100) / 100,
      finalAmount: Math.round(totalFinal * 100) / 100,
      pricingTier: fee.tier,
      breakdown: fee.breakdown,
      status: billPaid ? '已付' : '待付',
      payMethod: billPaid ? (['微信', '支付宝', '会员卡'][i % 3] as Bill['payMethod']) : undefined,
      paidAt: billPaid ? new Date(Date.now() + (bk.useDate < todayStr() ? -3600000 : 0)).toISOString() : undefined,
      seatsInfo,
      useDate: bk.useDate,
      startTime: bk.startTime,
      endTime: bk.endTime,
      durationMinutes: bk.durationMinutes,
      createdAt: bk.createdAt,
    });
  });

  return bills;
}
