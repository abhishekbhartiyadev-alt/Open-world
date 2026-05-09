import { create } from 'zustand';

const KEY = 'portfolio-game.settings.v1';

export type Quality = 'low' | 'high';

interface SettingsState {
  audioOn: boolean;
  quality: Quality;
  setAudio: (v: boolean) => void;
  setQuality: (q: Quality) => void;
  hydrate: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  audioOn: false, // off until first user input (autoplay policy)
  quality: 'high',
  setAudio: (audioOn) => {
    set({ audioOn });
    persist();
  },
  setQuality: (quality) => {
    set({ quality });
    persist();
  },
  hydrate: () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      set({
        audioOn: typeof data.audioOn === 'boolean' ? data.audioOn : false,
        quality: data.quality === 'low' ? 'low' : 'high',
      });
    } catch {
      // ignore
    }
  },
}));

function persist() {
  try {
    const { audioOn, quality } = useSettingsStore.getState();
    localStorage.setItem(KEY, JSON.stringify({ audioOn, quality }));
  } catch {
    // ignore
  }
}
