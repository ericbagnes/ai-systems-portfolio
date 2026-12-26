import { create } from 'zustand';

export interface ShortlistEntry {
  hustle_id: string;
  name: string;
  tagline: string;
  category: string;
  startup_cost_range: string;
  income_range: string;
  score: number;
}

export interface RecommendResult {
  chosenHustleId: string;
  rationale: string;
  confidence: 'low' | 'medium' | 'high';
  shortlist: ShortlistEntry[];
}

interface ResultStore {
  result: RecommendResult | null;
  setResult: (result: RecommendResult) => void;
  clear: () => void;
}

export const useResultStore = create<ResultStore>((set) => ({
  result: null,
  setResult: (result) => set({ result }),
  clear: () => set({ result: null }),
}));
