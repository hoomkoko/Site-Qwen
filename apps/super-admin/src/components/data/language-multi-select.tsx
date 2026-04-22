'use client';

import { useCallback, useId, useState } from 'react';

const LANGUAGES: { code: string; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'nl', name: 'Dutch' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'tr', name: 'Turkish' },
  { code: 'pl', name: 'Polish' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'fi', name: 'Finnish' },
  { code: 'el', name: 'Greek' },
  { code: 'cs', name: 'Czech' },
  { code: 'th', name: 'Thai' },
  { code: 'id', name: 'Indonesian' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'he', name: 'Hebrew' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ca', name: 'Catalan' },
];

function getName(code: string) {
  return LANGUAGES.find((l) => l.code === code)?.name ?? code;
}

interface LanguageMultiSelectProps {
  name: string;
  value: string[];
  onChange: (codes: string[]) => void;
  placeholder?: string;
}

export function LanguageMultiSelect({
  name,
  value: selected,
  onChange,
  placeholder = 'Add language...',
}: LanguageMultiSelectProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const suggestions = LANGUAGES.filter(
    (l) =>
      !selected.includes(l.code) &&
      (l.name.toLowerCase().includes(query.toLowerCase()) ||
        l.code.toLowerCase().includes(query.toLowerCase()))
  );

  const add = useCallback(
    (code: string) => {
      if (!selected.includes(code)) onChange([...selected, code]);
      setQuery('');
      setOpen(false);
    },
    [selected, onChange]
  );

  const remove = useCallback(
    (code: string) => onChange(selected.filter((c) => c !== code)),
    [selected, onChange]
  );

  return (
    <div className="tci-root">
      <input type="hidden" name={name} value={selected.join('\n')} />
      <div className="tci-field" onClick={() => document.getElementById(`${id}-in`)?.focus()}>
        <div className="tci-input-wrap">
          <input
            id={`${id}-in`}
            type="text"
            className="tci-input"
            value={query}
            placeholder={placeholder}
            autoComplete="off"
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const match = LANGUAGES.find(
                  (l) =>
                    l.code.toLowerCase() === query.toLowerCase() ||
                    l.name.toLowerCase() === query.toLowerCase()
                );
                if (match) add(match.code);
              }
            }}
          />
          {open && suggestions.length > 0 && (
            <ul className="tci-suggestions" role="listbox">
              {suggestions.slice(0, 8).map((l) => (
                <li
                  key={l.code}
                  role="option"
                  aria-selected={false}
                  className="tci-suggestion-item"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    add(l.code);
                  }}
                >
                  {l.name} <span className="lcm-code-hint">{l.code}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {selected.length > 0 ? (
        <div className="tci-chip-list">
          {selected.map((code) => (
            <span key={code} className="tci-chip">
              {getName(code)}
              <button
                type="button"
                className="tci-chip-remove"
                aria-label={`Remove ${getName(code)}`}
                onClick={(e) => {
                  e.stopPropagation();
                  remove(code);
                }}
              >
                x
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
