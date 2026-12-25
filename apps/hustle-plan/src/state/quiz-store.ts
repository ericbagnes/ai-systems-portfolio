import { create } from 'zustand';

import { EMPTY_ANSWERS, QuizAnswers } from '@/types/quiz';

function getAtPath(answers: QuizAnswers, path: string): unknown {
  return path.split('.').reduce<any>((value, key) => value?.[key], answers);
}

function setAtPath(answers: QuizAnswers, path: string, value: unknown): QuizAnswers {
  const keys = path.split('.');
  if (keys.length === 1) {
    return { ...answers, [keys[0]]: value };
  }
  const [outer, inner] = keys;
  return {
    ...answers,
    [outer]: { ...(answers as any)[outer], [inner]: value },
  };
}

interface QuizStore {
  answers: QuizAnswers;
  setSingle: (path: string, value: string) => void;
  toggleMulti: (path: string, value: string) => void;
  reset: () => void;
}

export const useQuizStore = create<QuizStore>((set) => ({
  answers: EMPTY_ANSWERS,

  setSingle: (path, value) =>
    set((state) => ({ answers: setAtPath(state.answers, path, value) })),

  toggleMulti: (path, value) =>
    set((state) => {
      const current = (getAtPath(state.answers, path) as string[]) ?? [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { answers: setAtPath(state.answers, path, next) };
    }),

  reset: () => set({ answers: EMPTY_ANSWERS }),
}));

export function getQuizValue(answers: QuizAnswers, path: string): unknown {
  return getAtPath(answers, path);
}
