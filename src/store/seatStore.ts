import { create } from 'zustand';
import type { Area, Seat, SeatType, SeatStatus } from '@/types';
import { readStore, writeStore } from '@/utils/storage';
import { genId } from '@/utils/time';
import { seedAreas, seedSeats } from '@/utils/seed';

interface SeatState {
  areas: Area[];
  seats: Seat[];
  initialized: boolean;
  init: () => void;
  addArea: (data: Omit<Area, 'id' | 'createdAt'>) => void;
  updateArea: (id: string, data: Partial<Area>) => void;
  removeArea: (id: string) => void;
  addSeat: (data: Omit<Seat, 'id' | 'createdAt' | 'usageCount'>) => void;
  updateSeat: (id: string, data: Partial<Seat>) => void;
  removeSeat: (id: string) => void;
  setSeatFixedTenant: (seatId: string, tenantName: string, expireAt: string) => void;
  clearFixedTenant: (seatId: string) => void;
  incrementUsage: (seatIds: string[]) => void;
}

const K_AREAS = 'areas';
const K_SEATS = 'seats';
const K_INIT = 'seat_init_v1';

export const useSeatStore = create<SeatState>((set, get) => ({
  areas: [],
  seats: [],
  initialized: false,

  init: () => {
    if (get().initialized) return;
    const inited = readStore<boolean>(K_INIT, false);
    if (!inited) {
      const areas = seedAreas();
      const seats = seedSeats(areas);
      writeStore(K_AREAS, areas);
      writeStore(K_SEATS, seats);
      writeStore(K_INIT, true);
      set({ areas, seats, initialized: true });
    } else {
      const areas = readStore<Area[]>(K_AREAS, seedAreas());
      const seats = readStore<Seat[]>(K_SEATS, seedSeats(areas));
      set({ areas, seats, initialized: true });
    }
  },

  addArea: (data) => {
    const area: Area = {
      id: genId('area_'),
      createdAt: new Date().toISOString(),
      ...data,
    };
    const areas = [...get().areas, area];
    writeStore(K_AREAS, areas);
    set({ areas });
  },

  updateArea: (id, data) => {
    const areas = get().areas.map(a => (a.id === id ? { ...a, ...data } : a));
    writeStore(K_AREAS, areas);
    set({ areas });
  },

  removeArea: (id) => {
    const areas = get().areas.filter(a => a.id !== id);
    const seats = get().seats.filter(s => s.areaId !== id);
    writeStore(K_AREAS, areas);
    writeStore(K_SEATS, seats);
    set({ areas, seats });
  },

  addSeat: (data) => {
    const seat: Seat = {
      id: genId('seat_'),
      usageCount: 0,
      createdAt: new Date().toISOString(),
      ...data,
    };
    const seats = [...get().seats, seat];
    writeStore(K_SEATS, seats);
    set({ seats });
  },

  updateSeat: (id, data) => {
    const seats = get().seats.map(s => (s.id === id ? { ...s, ...data } : s));
    writeStore(K_SEATS, seats);
    set({ seats });
  },

  removeSeat: (id) => {
    const seats = get().seats.filter(s => s.id !== id);
    writeStore(K_SEATS, seats);
    set({ seats });
  },

  setSeatFixedTenant: (seatId, tenantName, expireAt) => {
    const seats = get().seats.map(s =>
      s.id === seatId
        ? { ...s, isFixed: true, fixedTenantName: tenantName, fixedExpireAt: expireAt, fixedTenantId: genId('fix_') }
        : s,
    );
    writeStore(K_SEATS, seats);
    set({ seats });
  },

  clearFixedTenant: (seatId) => {
    const seats = get().seats.map(s =>
      s.id === seatId
        ? { ...s, isFixed: false, fixedTenantName: undefined, fixedExpireAt: undefined, fixedTenantId: undefined }
        : s,
    );
    writeStore(K_SEATS, seats);
    set({ seats });
  },

  incrementUsage: (seatIds) => {
    const setIds = new Set(seatIds);
    const seats = get().seats.map(s =>
      setIds.has(s.id) ? { ...s, usageCount: s.usageCount + 1 } : s,
    );
    writeStore(K_SEATS, seats);
    set({ seats });
  },
}));
