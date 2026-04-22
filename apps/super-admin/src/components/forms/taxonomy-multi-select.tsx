'use client';

import { useId, useMemo, useState } from 'react';

interface TaxonomyMultiSelectProps {
  name: string;
  label: string;
  options: string[];
  defaultValue?: string;
  hint?: string;
  placeholder?: string;
  maxItems?: number;
  allowFreeEntry?: boolean;
  onChange?: () => void;
}

function parseRows(value: string | undefined) {
  if (!value) return [];
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeOption(value: string) {
  return value.trim().toLowerCase();
}

export function TaxonomyMultiSelect({
  name,
  label,
  options,
  defaultValue,
  hint,
  placeholder = 'Search and add...',
  maxItems,
  allowFreeEntry = false,
  onChange,
}: TaxonomyMultiSelectProps) {
  const id = useId();
  const [selected, setSelected] = useState<string[]>(() => parseRows(defaultValue));
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const selectedLookup = useMemo(
    () => new Set(selected.map((item) => normalizeOption(item))),
    [selected]
  );

  const availableSuggestions = useMemo(() => {
    const normalizedQuery = normalizeOption(query);
    return options.filter((option) => {
      const key = normalizeOption(option);
      if (selectedLookup.has(key)) return false;
      if (!normalizedQuery) return true;
      return key.includes(normalizedQuery);
    });
  }, [options, query, selectedLookup]);

  function addValue(raw: string) {
    const value = raw.trim();
    if (!value) return;
    const exists = selected.some((item) => normalizeOption(item) === normalizeOption(value));
    if (exists) {
      setQuery('');
      return;
    }
    if (maxItems && selected.length >= maxItems) {
      setQuery('');
      return;
    }
    setSelected([...selected, value]);
    setQuery('');
    onChange?.();
  }

  function removeValue(value: string) {
    setSelected(selected.filter((item) => normalizeOption(item) !== normalizeOption(value)));
    onChange?.();
  }

  return (
    <label className="field field-span-full">
      <span>{label}</span>
      {hint ? <span className="field-hint">{hint}</span> : null}
      <input type="hidden" name={name} value={selected.join('\n')} />
      <div className="tci-root">
        <div className="tci-field">
          <div className="tci-input-wrap">
            <input
              id={`${id}-input`}
              type="text"
              className="tci-input"
              value={query}
              placeholder={placeholder}
              autoComplete="off"
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onChange={(event) => {
                setQuery(event.target.value);
                setOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                const exactMatch = options.find(
                  (option) => normalizeOption(option) === normalizeOption(query)
                );
                if (exactMatch) {
                  addValue(exactMatch);
                } else if (allowFreeEntry) {
                  addValue(query);
                }
              }}
              disabled={Boolean(maxItems && selected.length >= maxItems)}
            />
            {open && availableSuggestions.length > 0 ? (
              <ul className="tci-suggestions" role="listbox">
                {availableSuggestions.slice(0, 12).map((option) => (
                  <li
                    key={option}
                    role="option"
                    aria-selected={false}
                    className="tci-suggestion-item"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      addValue(option);
                    }}
                  >
                    {option}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
        {selected.length > 0 ? (
          <div className="tci-chip-list">
            {selected.map((value) => (
              <span key={value} className="tci-chip">
                {value}
                <button
                  type="button"
                  className="tci-chip-remove"
                  aria-label={`Remove ${value}`}
                  onClick={() => removeValue(value)}
                >
                  x
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>
      {maxItems ? (
        <span className="field-hint">
          {selected.length}/{maxItems} selected
        </span>
      ) : null}
    </label>
  );
}
