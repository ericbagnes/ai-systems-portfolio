import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** `${phase_order}-${step_title}` — unique within one hustle's roadmap. */
export type StepKey = string;

interface ProgressStore {
  completedByHustle: Record<string, StepKey[]>;
  startedAtByHustle: Record<string, number>;
  completedAtByHustle: Record<string, number>;
  /** Country from the most recently completed quiz — the first durable place it's
   * persisted client-side (quiz-store itself is ephemeral, not AsyncStorage-backed).
   * Used to fetch regional_platforms on the result/roadmap screens. */
  lastCountry: string | null;
  toggleStep: (hustleId: string, stepKey: StepKey) => void;
  isComplete: (hustleId: string, stepKey: StepKey) => boolean;
  ensureStarted: (hustleId: string) => void;
  markCompleted: (hustleId: string) => void;
  setLastCountry: (country: string) => void;
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      completedByHustle: {},
      startedAtByHustle: {},
      completedAtByHustle: {},
      lastCountry: null,

      toggleStep: (hustleId, stepKey) =>
        set((state) => {
          const current = state.completedByHustle[hustleId] ?? [];
          const next = current.includes(stepKey)
            ? current.filter((k) => k !== stepKey)
            : [...current, stepKey];
          return { completedByHustle: { ...state.completedByHustle, [hustleId]: next } };
        }),

      isComplete: (hustleId, stepKey) => (get().completedByHustle[hustleId] ?? []).includes(stepKey),

      ensureStarted: (hustleId) =>
        set((state) =>
          state.startedAtByHustle[hustleId]
            ? state
            : { startedAtByHustle: { ...state.startedAtByHustle, [hustleId]: Date.now() } },
        ),

      markCompleted: (hustleId) =>
        set((state) =>
          state.completedAtByHustle[hustleId]
            ? state
            : { completedAtByHustle: { ...state.completedAtByHustle, [hustleId]: Date.now() } },
        ),

      setLastCountry: (country) => set({ lastCountry: country }),
    }),
    {
      name: 'hustle-plan-progress',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function stepKey(phaseOrder: number, stepTitle: string): StepKey {
  return `${phaseOrder}-${stepTitle}`;
}
