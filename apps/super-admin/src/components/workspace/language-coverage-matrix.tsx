'use client';

import { useCallback, useId, useState } from 'react';

// Common ISO 639-1 language names
const LANGUAGE_LIST: { code: string; name: string }[] = [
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
  { code: 'hu', name: 'Hungarian' },
  { code: 'ro', name: 'Romanian' },
  { code: 'th', name: 'Thai' },
  { code: 'id', name: 'Indonesian' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'he', name: 'Hebrew' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ca', name: 'Catalan' },
];

export interface LanguageCoverage {
  language: string;
  inPerson: boolean;
  audio: boolean;
  written: boolean;
}

interface LanguageCoverageMatrixProps {
  /** Three hidden input names for in-person, audio, and written languages */
  nameInPerson: string;
  nameAudio: string;
  nameWritten: string;
  /** Initial rows — each row is one language with its three mode flags */
  value: LanguageCoverage[];
  onChange: (rows: LanguageCoverage[]) => void;
}

function getLanguageName(code: string) {
  return LANGUAGE_LIST.find((l) => l.code.toLowerCase() === code.toLowerCase())?.name ?? code;
}

export function LanguageCoverageMatrix({
  nameInPerson,
  nameAudio,
  nameWritten,
  value: rows,
  onChange,
}: LanguageCoverageMatrixProps) {
  const id = useId();
  const [typeahead, setTypeahead] = useState('');
  const [showDrop, setShowDrop] = useState(false);

  const suggestions = LANGUAGE_LIST.filter(
    (l) =>
      (l.name.toLowerCase().includes(typeahead.toLowerCase()) ||
        l.code.toLowerCase().includes(typeahead.toLowerCase())) &&
      !rows.some((r) => r.language.toLowerCase() === l.code.toLowerCase())
  );

  const addLanguage = useCallback(
    (code: string) => {
      if (rows.some((r) => r.language.toLowerCase() === code.toLowerCase())) return;
      onChange([...rows, { language: code, inPerson: true, audio: false, written: false }]);
      setTypeahead('');
      setShowDrop(false);
    },
    [rows, onChange]
  );

  const removeLanguage = useCallback(
    (code: string) => {
      onChange(rows.filter((r) => r.language !== code));
    },
    [rows, onChange]
  );

  const toggle = useCallback(
    (code: string, mode: 'inPerson' | 'audio' | 'written') => {
      onChange(rows.map((r) => (r.language === code ? { ...r, [mode]: !r[mode] } : r)));
    },
    [rows, onChange]
  );

  // Derive hidden input values (newline-separated language codes)
  const inPersonLangs = rows.filter((r) => r.inPerson).map((r) => r.language);
  const audioLangs = rows.filter((r) => r.audio).map((r) => r.language);
  const writtenLangs = rows.filter((r) => r.written).map((r) => r.language);

  return (
    <div className="lcm-root">
      {/* Hidden inputs for server action */}
      <input type="hidden" name={nameInPerson} value={inPersonLangs.join('\n')} />
      <input type="hidden" name={nameAudio} value={audioLangs.join('\n')} />
      <input type="hidden" name={nameWritten} value={writtenLangs.join('\n')} />

      {rows.length > 0 && (
        <div className="lcm-table-wrap">
          <table className="lcm-table">
            <caption className="sr-only">Language coverage matrix by delivery mode</caption>
            <thead>
              <tr>
                <th scope="col" className="lcm-th lcm-th-lang">
                  Language
                </th>
                <th scope="col" className="lcm-th lcm-th-mode">
                  In-person
                </th>
                <th scope="col" className="lcm-th lcm-th-mode">
                  Audio
                </th>
                <th scope="col" className="lcm-th lcm-th-mode">
                  Written
                </th>
                <th scope="col" className="lcm-th lcm-th-rm" aria-label="Remove" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.language} className="lcm-row">
                  <td className="lcm-td lcm-td-lang">
                    <span className="lcm-lang-name">{getLanguageName(row.language)}</span>
                    <span className="lcm-lang-code">{row.language}</span>
                  </td>
                  {(['inPerson', 'audio', 'written'] as const).map((mode) => (
                    <td key={mode} className="lcm-td lcm-td-mode">
                      <input
                        type="checkbox"
                        checked={row[mode]}
                        onChange={() => toggle(row.language, mode)}
                        aria-label={`${getLanguageName(row.language)} ${mode}`}
                        className="lcm-checkbox"
                      />
                    </td>
                  ))}
                  <td className="lcm-td lcm-td-rm">
                    <button
                      type="button"
                      className="irt-remove-btn"
                      aria-label={`Remove ${getLanguageName(row.language)}`}
                      onClick={() => removeLanguage(row.language)}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length === 0 && <p className="irt-empty">No languages added yet.</p>}

      <div className="lcm-add-row">
        <div className="lcm-typeahead-wrap">
          <input
            id={`${id}-typeahead`}
            type="text"
            className="irt-input lcm-typeahead"
            placeholder="Add language…"
            value={typeahead}
            onChange={(e) => {
              setTypeahead(e.target.value);
              setShowDrop(true);
            }}
            onFocus={() => setShowDrop(true)}
            onBlur={() => setTimeout(() => setShowDrop(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const match = LANGUAGE_LIST.find(
                  (l) =>
                    l.code.toLowerCase() === typeahead.toLowerCase() ||
                    l.name.toLowerCase() === typeahead.toLowerCase()
                );
                if (match) addLanguage(match.code);
                else if (typeahead.trim()) addLanguage(typeahead.trim().toLowerCase());
              }
            }}
            autoComplete="off"
          />
          {showDrop && suggestions.length > 0 && (
            <ul className="tci-suggestions" role="listbox">
              {suggestions.slice(0, 8).map((l) => (
                <li
                  key={l.code}
                  role="option"
                  aria-selected={false}
                  className="tci-suggestion-item"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addLanguage(l.code);
                  }}
                >
                  {l.name} <span className="lcm-code-hint">{l.code}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
