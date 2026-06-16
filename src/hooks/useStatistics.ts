import { useMemo } from 'react';
import type { Bill, Booking, Seat, Area, DailyTrendItem } from '@/types';
import { useBillStore } from '@/store/billStore';
import { useBookingStore } from '@/store/bookingStore';
import { useSeatStore } from '@/store/seatStore';
import { todayStr, addDays } from '@/utils/time';

export function useStatistics() {
  const bills = useBillStore(s => s.bills);
  const bookings = useBookingStore(s => s.bookings);
  const seats = useSeatStore(s => s.seats);
  const areas = useSeatStore(s => s.areas);

  const stats = useMemo(() => {
    const today = todayStr();
    const activeSeats = seats.filter(s => s.status === '启用' && !(s.isFixed && s.fixedTenantId));
    const totalSeats = activeSeats.length;

    const todayBookings = bookings.filter(
      b => b.useDate === today && b.status !== '已取消',
    );
    const occupiedSeatIds = new Set<string>();
    todayBookings.forEach(b => b.seatIds.forEach(id => occupiedSeatIds.add(id)));
    const occupiedSeats = occupiedSeatIds.size;
    const utilization = totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;

    const currentlyPresent = todayBookings.filter(b => b.status === '进行中').length;

    const billStats = useBillStore.getState().getStatistics();

    return {
      todayRevenue: billStats.todayRevenue,
      monthRevenue: billStats.monthRevenue,
      totalSeats,
      occupiedSeats,
      freeSeats: Math.max(0, totalSeats - occupiedSeats),
      utilization,
      currentlyPresent,
      pendingBills: billStats.pendingBills,
      totalBills: billStats.totalBills,
    };
  }, [bills, bookings, seats, areas]);

  const trend7: DailyTrendItem[] = useMemo(() => {
    const result: DailyTrendItem[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDays(todayStr(), -i);
      const dayBills = bills.filter(
        b => b.useDate === date && b.status !== '已退',
      );
      const revenue = dayBills.reduce((s, b) => s + b.finalAmount, 0);

      const dayBookings = bookings.filter(
        b => b.useDate === date && b.status !== '已取消',
      );
      const occupiedSet = new Set<string>();
      dayBookings.forEach(b => b.seatIds.forEach(id => occupiedSet.add(id)));
      const totalActive = seats.filter(
        s => s.status === '启用' && !(s.isFixed && s.fixedTenantId),
      ).length;
      const util = totalActive > 0 ? Math.round((occupiedSet.size / totalActive) * 100) : 0;

      result.push({
        date: date.slice(5),
        revenue: Math.round(revenue * 100) / 100,
        utilization: util,
      });
    }
    return result;
  }, [bills, bookings, seats]);

  const recentBookings = useMemo(() => {
    return [...bookings]
      .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
      .slice(0, 8);
  }, [bookings]);

  return { stats, trend7, recentBookings };
}
