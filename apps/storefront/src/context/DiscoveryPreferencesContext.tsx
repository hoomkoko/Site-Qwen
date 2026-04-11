'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const DISCOVERY_PREFERENCES_KEY = 'sealand_discovery_preferences';
const MAX_INTENTS = 6;

interface DiscoveryPreferencesState {
  lastSearch: string;
  preferredIntents: string[];
}

interface DiscoveryPreferencesContextType extends DiscoveryPreferencesState {
  setLastSearch: (value: string) => void;
  togglePreferredIntent: (value: string) => void;
  resetDiscoveryPreferences: () => void;
}

const DEFAULT_STATE: DiscoveryPreferencesState = {
  lastSearch: '',
  preferredIntents: [],
};

const DiscoveryPreferencesContext = createContext<DiscoveryPreferencesContextType | null>(null);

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

export function DiscoveryPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DiscoveryPreferencesState>(() => readStoredPreferences());

  const persist = useCallback((next: DiscoveryPreferencesState) => {
    localStorage.setItem(DISCOVERY_PREFERENCES_KEY, JSON.stringify(next));
    setState(next);
  }, []);

  const setLastSearch = useCallback(
    (value: string) => {
      const next = { ...state, lastSearch: value };
      persist(next);
    },
    [persist, state]
  );

  const togglePreferredIntent = useCallback(
    (value: string) => {
      const normalized = value.trim();
      if (!normalized) return;
      const hasIntent = state.preferredIntents.includes(normalized);
      const preferredIntents = hasIntent
        ? state.preferredIntents.filter((entry) => entry !== normalized)
        : [normalized, ...state.preferredIntents.filter((entry) => entry !== normalized)].slice(
            0,
            MAX_INTENTS
          );
      persist({ ...state, preferredIntents });
    },
    [persist, state]
  );

  const resetDiscoveryPreferences = useCallback(() => {
    localStorage.removeItem(DISCOVERY_PREFERENCES_KEY);
    setState(DEFAULT_STATE);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      setLastSearch,
      togglePreferredIntent,
      resetDiscoveryPreferences,
    }),
    [resetDiscoveryPreferences, setLastSearch, state, togglePreferredIntent]
  );

  return (
    <DiscoveryPreferencesContext.Provider value={value}>
      {children}
    </DiscoveryPreferencesContext.Provider>
  );
}

export function useDiscoveryPreferences() {
  const context = useContext(DiscoveryPreferencesContext);
  if (!context)
    throw new Error('useDiscoveryPreferences must be used within DiscoveryPreferencesProvider');
  return context;
}
