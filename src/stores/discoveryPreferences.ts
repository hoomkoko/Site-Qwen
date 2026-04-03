'use client';

import { create } from 'zustand';

const DISCOVERY_PREFERENCES_KEY = 'sealand_discovery_preferences';
const MAX_INTENTS = 6;

interface DiscoveryPreferencesState {
  lastSearch: string;
  preferredIntents: string[];
}

interface DiscoveryPreferencesStore extends DiscoveryPreferencesState {
  _hydrated: boolean;
  _hydrate: () => void;
  setLastSearch: (value: string) => void;
  togglePreferredIntent: (value: string) => void;
  resetDiscoveryPreferences: () => void;
}

const DEFAULT_STATE: DiscoveryPreferencesState = {
  lastSearch: '',
  preferredIntents: [],
};

function readStoredPreferences(): DiscoveryPreferencesState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const parsed = JSON.parse(
      localStorage.getItem(DISCOVERY_PREFERENCES_KEY) || 'null'
    ) as DiscoveryPreferencesState | null;
    if (!parsed) return DEFAULT_STATE;
    return {
      lastSearch: parsed.lastSearch || '',
      preferredIntents: Array.isArray(parsed.preferredIntents)
        ? parsed.preferredIntents.slice(0, MAX_INTENTS)
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function persist(state: DiscoveryPreferencesState) {
  localStorage.setItem(DISCOVERY_PREFERENCES_KEY, JSON.stringify(state));
}

const useDiscoveryPreferencesStore = create<DiscoveryPreferencesStore>((set, get) => ({
  ...DEFAULT_STATE,
  _hydrated: false,
  _hydrate: () => set({ ...readStoredPreferences(), _hydrated: true }),
  setLastSearch: (value) => {
    const next = { lastSearch: value, preferredIntents: get().preferredIntents };
    persist(next);
    set(next);
  },
  togglePreferredIntent: (value) => {
    const normalized = value.trim();
    if (!normalized) return;
    const current = get().preferredIntents;
    const hasIntent = current.includes(normalized);
    const preferredIntents = hasIntent
      ? current.filter((entry) => entry !== normalized)
      : [normalized, ...current.filter((entry) => entry !== normalized)].slice(0, MAX_INTENTS);
    const next = { lastSearch: get().lastSearch, preferredIntents };
    persist(next);
    set(next);
  },
  resetDiscoveryPreferences: () => {
    localStorage.removeItem(DISCOVERY_PREFERENCES_KEY);
    set(DEFAULT_STATE);
  },
}));

/** Drop-in replacement for the old useDiscoveryPreferences context hook */
export function useDiscoveryPreferences() {
  const store = useDiscoveryPreferencesStore();
  if (!store._hydrated && typeof window !== 'undefined') {
    store._hydrate();
  }
  return {
    lastSearch: store.lastSearch,
    preferredIntents: store.preferredIntents,
    setLastSearch: store.setLastSearch,
    togglePreferredIntent: store.togglePreferredIntent,
    resetDiscoveryPreferences: store.resetDiscoveryPreferences,
  };
}
