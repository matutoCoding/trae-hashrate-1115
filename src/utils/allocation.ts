import type { AllocationInput, AllocationResult, Booking, Seat, Area } from '@/types';
import { isOverlap, toMin } from './time';

function groupSeatsByArea(seats: Seat[]): Record<string, Seat[]> {
  const map: Record<string, Seat[]> = {};
  seats.forEach(s => {
    if (!map[s.areaId]) map[s.areaId] = [];
    map[s.areaId].push(s);
  });
  return map;
}

function getContiguousGroupsInArea(seats: Seat[]): Seat[][] {
  const sorted = [...seats].sort((a, b) =>
    a.row !== b.row ? a.row - b.row : a.col - b.col,
  );
  const groups: Seat[][] = [];
  let current: Seat[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (
      prev.row === cur.row &&
      cur.col - prev.col === 1
    ) {
      current.push(cur);
    } else {
      groups.push(current);
      current = [cur];
    }
  }
  if (current.length) groups.push(current);
  return groups;
}

function calcContiguousScore(group: Seat[], need: number): number {
  if (group.length >= need) return 1.0;
  if (group.length === 0) return 0;
  const segments = Math.ceil(need / Math.max(group.length, 1));
  return Math.max(0, 1 - (segments - 1) * 0.2);
}

interface AvailabilityMap {
  [seatId: string]: boolean;
}

function buildAvailability(
  seats: Seat[],
  bookings: Booking[],
  date: string,
  start: string,
  end: string,
): AvailabilityMap {
  const map: AvailabilityMap = {};
  seats.forEach(s => {
    if (s.status !== '启用') {
      map[s.id] = false;
      return;
    }
    if (s.isFixed && s.fixedTenantId) {
      map[s.id] = false;
      return;
    }
    const conflict = bookings.find(
      b =>
        b.useDate === date &&
        b.seatIds.includes(s.id) &&
        isOverlap(b.startTime, b.endTime, start, end) &&
        b.status !== '已取消',
    );
    map[s.id] = !conflict;
  });
  return map;
}

function areaOccupancyRate(
  areaId: string,
  allSeats: Seat[],
  availability: AvailabilityMap,
): number {
  const areaSeats = allSeats.filter(s => s.areaId === areaId && s.status === '启用' && !(s.isFixed && s.fixedTenantId));
  if (areaSeats.length === 0) return 0;
  const occupied = areaSeats.filter(s => !availability[s.id]).length;
  return occupied / areaSeats.length;
}

function seatUsageBalance(seats: Seat[]): Record<string, number> {
  const counts = seats.map(s => s.usageCount);
  const max = Math.max(...counts, 1);
  const min = Math.min(...counts, 0);
  const range = max - min || 1;
  const map: Record<string, number> = {};
  seats.forEach(s => {
    map[s.id] = 1 - (s.usageCount - min) / range;
  });
  return map;
}

function pickFromGroup(group: Seat[], count: number, balanceMap: Record<string, number>): Seat[] {
  if (group.length <= count) return group.slice();
  let best: Seat[] = [];
  let bestScore = -1;
  for (let i = 0; i <= group.length - count; i++) {
    const window = group.slice(i, i + count);
    const avg = window.reduce((sum, s) => sum + (balanceMap[s.id] ?? 0.5), 0) / count;
    if (avg > bestScore) {
      bestScore = avg;
      best = window;
    }
  }
  return best;
}

function pickBestNonContiguous(pool: Seat[], count: number, balanceMap: Record<string, number>): Seat[] {
  return [...pool]
    .sort((a, b) => (balanceMap[b.id] ?? 0.5) - (balanceMap[a.id] ?? 0.5))
    .slice(0, count);
}

export function findBestSeats(
  input: AllocationInput,
  seats: Seat[],
  areas: Area[],
  bookings: Booking[],
): AllocationResult | null {
  const { date, startTime, endTime, count, preferences } = input;
  if (count <= 0) return null;

  const availability = buildAvailability(seats, bookings, date, startTime, endTime);
  let availableSeats = seats.filter(s => availability[s.id]);

  if (preferences?.seatTypes?.length) {
    availableSeats = availableSeats.filter(s => preferences!.seatTypes!.includes(s.type));
  }
  if (preferences?.areaIds?.length) {
    availableSeats = availableSeats.filter(s => preferences!.areaIds!.includes(s.areaId));
  }

  if (availableSeats.length < count) return null;

  const areaMap = new Map(areas.map(a => [a.id, a]));
  const seatAreaLookup = new Map(seats.map(s => [s.id, areaMap.get(s.areaId)]));
  const balanceMap = seatUsageBalance(availableSeats);

  const allowCrossArea = preferences?.allowCrossArea ?? false;
  const prioritizeContiguous = preferences?.prioritizeContiguous ?? true;

  let bestResult: AllocationResult | null = null;

  const byArea = groupSeatsByArea(availableSeats);

  const areaIds = allowCrossArea
    ? Object.keys(byArea)
    : Object.keys(byArea).filter(k => byArea[k].length >= count);

  for (const areaId of areaIds) {
    const areaSeats = byArea[areaId];
    const area = areaMap.get(areaId);
    const areaName = area?.name ?? '未知区域';

    let candidates: Seat[];
    let contiguousScore: number;
    let isContiguous = false;

    if (prioritizeContiguous) {
      const contigGroups = getContiguousGroupsInArea(areaSeats);
      const perfect = contigGroups.find(g => g.length >= count);
      if (perfect) {
        candidates = pickFromGroup(perfect, count, balanceMap);
        contiguousScore = 1.0;
        isContiguous = true;
      } else {
        const bestGroup = contigGroups.sort((a, b) => b.length - a.length)[0];
        contiguousScore = calcContiguousScore(bestGroup ?? [], count);
        candidates = pickBestNonContiguous(areaSeats, count, balanceMap);
      }
    } else {
      candidates = pickBestNonContiguous(areaSeats, count, balanceMap);
      contiguousScore = 0.3;
    }

    const occupancy = areaOccupancyRate(areaId, seats, availability);
    const areaBalanceScore = 1 - occupancy;

    const seatBalanceScore =
      candidates.reduce((sum, s) => sum + (balanceMap[s.id] ?? 0.5), 0) / candidates.length;

    const seatTypes = preferences?.seatTypes;
    let typePreferenceScore: number;
    if (!seatTypes || seatTypes.length === 0) {
      typePreferenceScore = 0.8;
    } else {
      const match = candidates.filter(s => seatTypes.includes(s.type)).length;
      typePreferenceScore = match / candidates.length;
    }

    const finalScore =
      contiguousScore * 0.4 +
      areaBalanceScore * 0.25 +
      seatBalanceScore * 0.2 +
      typePreferenceScore * 0.15;

    if (!bestResult || finalScore > bestResult.score) {
      const reasons: string[] = [];
      if (isContiguous) reasons.push(`连续${count}个座位`);
      else reasons.push(`非连续（该区域无可连续${count}座）`);
      reasons.push(`${areaName}当前空闲占比高`);
      if (seatTypes?.length) reasons.push(`匹配类型偏好`);

      bestResult = {
        seatIds: candidates.map(s => s.id),
        score: Math.round(finalScore * 1000) / 1000,
        reason: reasons.join('；'),
        contiguous: isContiguous,
        areaName,
        details: {
          contiguousScore: Math.round(contiguousScore * 100) / 100,
          areaBalanceScore: Math.round(areaBalanceScore * 100) / 100,
          seatBalanceScore: Math.round(seatBalanceScore * 100) / 100,
          typePreferenceScore: Math.round(typePreferenceScore * 100) / 100,
        },
      };
    }
  }

  if (!bestResult && allowCrossArea) {
    const crossCandidates = pickBestNonContiguous(availableSeats, count, balanceMap);
    const firstArea = seatAreaLookup.get(crossCandidates[0].id);
    bestResult = {
      seatIds: crossCandidates.map(s => s.id),
      score: 0.5,
      reason: '跨区域组合分配（无单区域满足）',
      contiguous: false,
      areaName: firstArea ? `${firstArea.name}等` : '多区域',
      details: {
        contiguousScore: 0.2,
        areaBalanceScore: 0.6,
        seatBalanceScore: 0.7,
        typePreferenceScore: 0.5,
      },
    };
  }

  return bestResult;
}

export function isSeatAvailable(
  seatId: string,
  date: string,
  start: string,
  end: string,
  bookings: Booking[],
  seats: Seat[],
): boolean {
  const seat = seats.find(s => s.id === seatId);
  if (!seat) return false;
  if (seat.status !== '启用') return false;
  if (seat.isFixed && seat.fixedTenantId) return false;
  const conflict = bookings.find(
    b =>
      b.useDate === date &&
      b.seatIds.includes(seatId) &&
      isOverlap(b.startTime, b.endTime, start, end) &&
      b.status !== '已取消',
  );
  return !conflict;
}

export { getContiguousGroupsInArea as getContiguousGroups };
export { toMin };
