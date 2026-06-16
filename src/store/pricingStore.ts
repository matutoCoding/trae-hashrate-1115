import { create } from 'zustand';
import type { PricingRule, PeakHour } from '@/types';
import { readStore, writeStore } from '@/utils/storage';
import { seedPricingRule } from '@/utils/seed';

interface PricingState {
  rule: PricingRule;
  initialized: boolean;
  init: () => void;
  updateRule: (data: Partial<PricingRule>) => void;
  setPeakHours: (hours: PeakHour[]) => void;
  reset: () => void;
}

const K_RULE = 'pricing_rule';
const K_INIT = 'pricing_init_v1';

export const usePricingStore = create<PricingState>((set, get) => ({
  rule: seedPricingRule(),
  initialized: false,

  init: () => {
    if (get().initialized) return;
    const inited = readStore<boolean>(K_INIT, false);
    let rule = get().rule;
    if (!inited) {
      rule = seedPricingRule();
      writeStore(K_RULE, rule);
      writeStore(K_INIT, true);
    } else {
      rule = readStore<PricingRule>(K_RULE, seedPricingRule());
    }
    set({ rule, initialized: true });
  },

  updateRule: (data) => {
    const rule = { ...get().rule, ...data, updatedAt: new Date().toISOString() };
    writeStore(K_RULE, rule);
    set({ rule });
  },

  setPeakHours: (hours) => {
    const rule = { ...get().rule, peakHours: hours, updatedAt: new Date().toISOString() };
    writeStore(K_RULE, rule);
    set({ rule });
  },

  reset: () => {
    const rule = { ...seedPricingRule(), id: get().rule.id, updatedAt: new Date().toISOString() };
    writeStore(K_RULE, rule);
    set({ rule });
  },
}));
