import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(fromISO: string, toISO: string): number {
  const from = new Date(`${fromISO}T00:00:00`);
  const to = new Date(`${toISO}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

interface StreakStore {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  /** Call once per completed step. No-ops if today was already recorded; resets to 1 on any
   * gap of more than one day, same "forgiving to yesterday, not further back" rule Duolingo uses. */
  recordActivity: () => void;
}

export const useStreakStore = create<StreakStore>()(
  persist(
    (set, get) => ({
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,

      recordActivity: () => {
        const today = todayISO();
        const { lastActiveDate, currentStreak, longestStreak } = get();
        if (lastActiveDate === today) return;

        const gap = lastActiveDate ? daysBetween(lastActiveDate, today) : null;
        const nextStreak = gap === 1 ? currentStreak + 1 : 1;

        set({
          currentStreak: nextStreak,
          longestStreak: Math.max(longestStreak, nextStreak),
          lastActiveDate: today,
        });
      },
    }),
    {
      name: 'hustle-plan-streak',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
