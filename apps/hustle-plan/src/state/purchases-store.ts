import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface PurchasesStore {
  /** True once the one-time "unlock everything" purchase has been made or restored.
   * Global, not per-hustle — unlike the ad-gate, a purchase unlocks every roadmap. */
  hasUnlockedAll: boolean;
  unlockAll: () => void;
}

export const usePurchasesStore = create<PurchasesStore>()(
  persist(
    (set) => ({
      hasUnlockedAll: false,
      unlockAll: () => set({ hasUnlockedAll: true }),
    }),
    {
      name: 'hustle-plan-purchases',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
