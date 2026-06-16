import { create } from 'zustand';
import type { Booking, BookingMode, BookingStatus, Student } from '@/types';
import { readStore, writeStore } from '@/utils/storage';
import { diffMinutes, genId } from '@/utils/time';
import { seedBookings, seedStudents } from '@/utils/seed';

interface BookingState {
  bookings: Booking[];
  students: Student[];
  initialized: boolean;
  init: (seats: any[], areaList: any[]) => void;
  addStudent: (data: Omit<Student, 'id' | 'createdAt' | 'totalHours'>) => Student;
  getOrCreateStudent: (name: string, phone: string) => Student;
  createBooking: (params: {
    studentName: string;
    studentPhone: string;
    seatIds: string[];
    mode: BookingMode;
    useDate: string;
    startTime: string;
    endTime: string;
    allocationReason: string;
    isFixedMonthly?: boolean;
  }) => Booking;
  updateBookingStatus: (id: string, status: BookingStatus) => void;
  cancelBooking: (id: string) => void;
  getBookingsByDate: (date: string) => Booking[];
  getActiveBookingsForSeat: (seatId: string, date: string) => Booking[];
}

const K_BOOKINGS = 'bookings';
const K_STUDENTS = 'students';
const K_INIT = 'booking_init_v1';

export const useBookingStore = create<BookingState>((set, get) => ({
  bookings: [],
  students: [],
  initialized: false,

  init: (seats, _areaList) => {
    if (get().initialized) return;
    const inited = readStore<boolean>(K_INIT, false);
    if (!inited) {
      const students = seedStudents();
      const bookings = seedBookings(seats, students);
      writeStore(K_STUDENTS, students);
      writeStore(K_BOOKINGS, bookings);
      writeStore(K_INIT, true);
      set({ bookings, students, initialized: true });
    } else {
      const students = readStore<Student[]>(K_STUDENTS, seedStudents());
      const bookings = readStore<Booking[]>(K_BOOKINGS, []);
      set({ bookings, students, initialized: true });
    }
  },

  addStudent: (data) => {
    const stu: Student = {
      id: genId('stu_'),
      totalHours: 0,
      createdAt: new Date().toISOString(),
      ...data,
    };
    const students = [...get().students, stu];
    writeStore(K_STUDENTS, students);
    set({ students });
    return stu;
  },

  getOrCreateStudent: (name, phone) => {
    const exist = get().students.find(s => s.phone === phone);
    if (exist) return exist;
    return get().addStudent({ name, phone, memberType: '普通' });
  },

  createBooking: (params) => {
    const stu = get().getOrCreateStudent(params.studentName, params.studentPhone);
    const duration = diffMinutes(params.startTime, params.endTime);
    const booking: Booking = {
      id: genId('bk_'),
      studentId: stu.id,
      studentName: stu.name,
      studentPhone: stu.phone,
      seatIds: params.seatIds,
      mode: params.mode,
      useDate: params.useDate,
      startTime: params.startTime,
      endTime: params.endTime,
      durationMinutes: duration,
      status: '预订中',
      allocationReason: params.allocationReason,
      isFixedMonthly: params.isFixedMonthly,
      createdAt: new Date().toISOString(),
    };
    const bookings = [booking, ...get().bookings];
    writeStore(K_BOOKINGS, bookings);
    set({ bookings });
    return booking;
  },

  updateBookingStatus: (id, status) => {
    const bookings = get().bookings.map(b => (b.id === id ? { ...b, status } : b));
    writeStore(K_BOOKINGS, bookings);
    set({ bookings });
  },

  cancelBooking: (id) => {
    get().updateBookingStatus(id, '已取消');
  },

  getBookingsByDate: (date) => {
    return get().bookings.filter(
      b => b.useDate === date && b.status !== '已取消',
    );
  },

  getActiveBookingsForSeat: (seatId, date) => {
    return get().bookings.filter(
      b =>
        b.useDate === date &&
        b.seatIds.includes(seatId) &&
        b.status !== '已取消',
    );
  },
}));
