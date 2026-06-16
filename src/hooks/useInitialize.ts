import { useEffect, useState } from 'react';
import { useSeatStore } from '@/store/seatStore';
import { useBookingStore } from '@/store/bookingStore';
import { usePricingStore } from '@/store/pricingStore';
import { useBillStore } from '@/store/billStore';

export function useInitialize() {
  const [ready, setReady] = useState(false);
  const seatInit = useSeatStore(s => s.init);
  const bookingInit = useBookingStore(s => s.init);
  const pricingInit = usePricingStore(s => s.init);
  const billInit = useBillStore(s => s.init);

  const seats = useSeatStore(s => s.seats);
  const areas = useSeatStore(s => s.areas);
  const bookings = useBookingStore(s => s.bookings);
  const rule = usePricingStore(s => s.rule);

  useEffect(() => {
    seatInit();
    pricingInit();
  }, []);

  useEffect(() => {
    if (seats.length > 0) {
      bookingInit(seats, areas);
    }
  }, [seats.length, areas.length]);

  useEffect(() => {
    if (bookings.length > 0 && areas.length > 0) {
      billInit(bookings, areas, seats, rule);
    }
  }, [bookings.length, areas.length, seats.length]);

  useEffect(() => {
    const allReady =
      useSeatStore.getState().initialized &&
      useBookingStore.getState().initialized &&
      usePricingStore.getState().initialized &&
      useBillStore.getState().initialized;
    if (allReady) {
      const t = setTimeout(() => setReady(true), 300);
      return () => clearTimeout(t);
    }
  }, [seats, bookings, areas]);

  return ready;
}
