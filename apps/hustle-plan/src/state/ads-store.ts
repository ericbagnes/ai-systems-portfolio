import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface AdsStore {
  /** Hustle ids whose roadmap has been unlocked by a completed rewarded-ad watch. */
  unlockedHustleIds: string[];
  unlock: (hustleId: string) => void;
  isUnlocked: (hustleId: string) => boolean;
}

export const useAdsStore = create<AdsStore>()(
  persist(
    (set, get) => ({
      unlockedHustleIds: [],

      unlock: (hustleId) =>
        set((state) =>
          state.unlockedHustleIds.includes(hustleId)
            ? state
            : { unlockedHustleIds: [...state.unlockedHustleIds, hustleId] },
        ),

      isUnlocked: (hustleId) => get().unlockedHustleIds.includes(hustleId),
    }),
    {
      name: 'hustle-plan-ads',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
