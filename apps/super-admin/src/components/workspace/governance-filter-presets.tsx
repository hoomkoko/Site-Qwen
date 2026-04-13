'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

type GovernancePresetScope = 'releases' | 'audit';

type GovernancePreset = {
  id: string;
  name: string;
  query: string;
  createdAt: string;
};

type GovernanceFilterPresetsProps = {
  scope: GovernancePresetScope;
};

const PRESET_STORAGE_PREFIX = 'sealand.super-admin.governance.presets.v1';
const DEFAULT_STORAGE_PREFIX = 'sealand.super-admin.governance.default.v1';

function readStoredPresets(storageKey: string): GovernancePreset[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry) => {
        if (!entry || typeof entry !== 'object') {
          return null;
        }

        const id = typeof entry.id === 'string' ? entry.id : '';
        const name = typeof entry.name === 'string' ? entry.name : '';
        const query = typeof entry.query === 'string' ? entry.query : '';
        const createdAt = typeof entry.createdAt === 'string' ? entry.createdAt : '';

        if (!id || !name) {
          return null;
        }

        return { id, name, query, createdAt };
      })
      .filter((entry): entry is GovernancePreset => Boolean(entry));
  } catch {
    return [];
  }
}

function writeStoredPresets(storageKey: string, presets: GovernancePreset[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(presets.slice(0, 15)));
}

function readDefaultPresetId(defaultStorageKey: string) {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage.getItem(defaultStorageKey);
}

function writeDefaultPresetId(defaultStorageKey: string, presetId: string | null) {
  if (typeof window === 'undefined') {
    return;
  }

  if (!presetId) {
    window.localStorage.removeItem(defaultStorageKey);
    return;
  }

  window.localStorage.setItem(defaultStorageKey, presetId);
}

function normalizeQueryString(query: string) {
  return query.replace(/^\?+/, '').trim();
}

function isMeaningfulQuery(query: string) {
  const normalized = normalizeQueryString(query);
  if (!normalized) {
    return false;
  }

  const params = new URLSearchParams(normalized);
  return [...params.entries()].some(([, value]) => value.trim().length > 0);
}

function buildPresetId(scope: GovernancePresetScope) {
  return `${scope}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function GovernanceFilterPresets({ scope }: GovernanceFilterPresetsProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const storageKey = useMemo(() => `${PRESET_STORAGE_PREFIX}.${scope}`, [scope]);
  const defaultStorageKey = useMemo(() => `${DEFAULT_STORAGE_PREFIX}.${scope}`, [scope]);
  const [presets, setPresets] = useState<GovernancePreset[]>(() => readStoredPresets(storageKey));
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [defaultPresetId, setDefaultPresetId] = useState<string | null>(() =>
    readDefaultPresetId(defaultStorageKey)
  );
  const defaultAppliedRef = useRef(false);
  const currentQuery = searchParams.toString();
  const hasCurrentFilters = isMeaningfulQuery(currentQuery);

  useEffect(() => {
    if (defaultAppliedRef.current) {
      return;
    }

    if (!defaultPresetId) {
      defaultAppliedRef.current = true;
      return;
    }

    const defaultPreset = presets.find((preset) => preset.id === defaultPresetId);
    if (!defaultPreset) {
      defaultAppliedRef.current = true;
      return;
    }

    if (hasCurrentFilters) {
      defaultAppliedRef.current = true;
      return;
    }

    const normalizedQuery = normalizeQueryString(defaultPreset.query);
    if (!isMeaningfulQuery(normalizedQuery)) {
      defaultAppliedRef.current = true;
      return;
    }

    defaultAppliedRef.current = true;

    startTransition(() => {
      router.replace(`${pathname}?${normalizedQuery}`, { scroll: false });
    });
  }, [defaultPresetId, hasCurrentFilters, pathname, presets, router, startTransition]);

  function applyPresetById(presetId: string) {
    const preset = presets.find((entry) => entry.id === presetId);
    if (!preset) {
      return;
    }

    const normalizedQuery = normalizeQueryString(preset.query);
    startTransition(() => {
      router.replace(normalizedQuery ? `${pathname}?${normalizedQuery}` : pathname, {
        scroll: false,
      });
    });
  }

  function handleSaveCurrentPreset() {
    if (!hasCurrentFilters) {
      return;
    }

    const suggestedName = `${scope === 'releases' ? 'Release' : 'Audit'} preset ${presets.length + 1}`;
    const name = window.prompt('Preset name', suggestedName);
    if (!name || !name.trim()) {
      return;
    }

    const newPreset: GovernancePreset = {
      id: buildPresetId(scope),
      name: name.trim(),
      query: currentQuery,
      createdAt: new Date().toISOString(),
    };

    const nextPresets = [newPreset, ...presets.filter((preset) => preset.query !== currentQuery)];
    setPresets(nextPresets);
    setSelectedPresetId(newPreset.id);
    writeStoredPresets(storageKey, nextPresets);
  }

  function handleDeletePreset() {
    if (!selectedPresetId) {
      return;
    }

    const nextPresets = presets.filter((preset) => preset.id !== selectedPresetId);
    setPresets(nextPresets);
    setSelectedPresetId('');
    writeStoredPresets(storageKey, nextPresets);

    if (defaultPresetId === selectedPresetId) {
      setDefaultPresetId(null);
      writeDefaultPresetId(defaultStorageKey, null);
    }
  }

  function handleSetDefaultPreset() {
    if (!selectedPresetId) {
      return;
    }

    setDefaultPresetId(selectedPresetId);
    writeDefaultPresetId(defaultStorageKey, selectedPresetId);
  }

  function handleClearDefaultPreset() {
    setDefaultPresetId(null);
    writeDefaultPresetId(defaultStorageKey, null);
  }

  return (
    <section className="workspace-panel governance-preset-bar">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Saved presets</span>
          <h2>Persisted {scope} filters</h2>
        </div>
      </div>

      <div className="governance-preset-controls">
        <select
          value={selectedPresetId}
          onChange={(event) => setSelectedPresetId(event.target.value)}
          aria-label={`Select ${scope} preset`}
          disabled={!presets.length}
        >
          <option value="">Choose preset</option>
          {presets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
              {defaultPresetId === preset.id ? ' (default)' : ''}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="control-secondary-link"
          onClick={() => applyPresetById(selectedPresetId)}
          disabled={!selectedPresetId || isPending}
        >
          Apply
        </button>
        <button
          type="button"
          className="control-secondary-link"
          onClick={handleSaveCurrentPreset}
          disabled={!hasCurrentFilters}
        >
          Save current
        </button>
        <button
          type="button"
          className="control-secondary-link"
          onClick={handleSetDefaultPreset}
          disabled={!selectedPresetId}
        >
          Set default
        </button>
        <button
          type="button"
          className="control-secondary-link"
          onClick={handleClearDefaultPreset}
          disabled={!defaultPresetId}
        >
          Clear default
        </button>
        <button
          type="button"
          className="control-secondary-link"
          onClick={handleDeletePreset}
          disabled={!selectedPresetId}
        >
          Delete
        </button>
      </div>
    </section>
  );
}
