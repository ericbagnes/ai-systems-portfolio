import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export const MAX_VISION_BOARD_PHOTOS = 4;

interface VisionBoardStore {
  photoUris: string[];
  addPhoto: (uri: string) => void;
  removePhoto: (uri: string) => void;
}

/**
 * Device-local only, same AsyncStorage-backed pattern as progress-store.ts — no accounts
 * exist yet (see AGENTS.md), so there's nowhere to upload to. On web specifically, picked
 * images resolve to session-scoped blob: URLs that won't survive a page reload; on native
 * they're real file:// URIs and persist normally.
 */
export const useVisionBoardStore = create<VisionBoardStore>()(
  persist(
    (set) => ({
      photoUris: [],

      addPhoto: (uri) =>
        set((state) => {
          if (state.photoUris.length >= MAX_VISION_BOARD_PHOTOS || state.photoUris.includes(uri)) return state;
          return { photoUris: [...state.photoUris, uri] };
        }),

      removePhoto: (uri) => set((state) => ({ photoUris: state.photoUris.filter((u) => u !== uri) })),
    }),
    {
      name: 'hustle-plan-vision-board',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
