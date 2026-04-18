'use client';

import { useRef, useState } from 'react';

// ─── Common ISO 639-1 language list ──────────────────────────────────────────

export const LANGUAGES: { code: string; name: string }[] = [
  { code: 'af', name: 'Afrikaans' },
  { code: 'sq', name: 'Albanian' },
  { code: 'am', name: 'Amharic' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hy', name: 'Armenian' },
  { code: 'az', name: 'Azerbaijani' },
  { code: 'eu', name: 'Basque' },
  { code: 'be', name: 'Belarusian' },
  { code: 'bn', name: 'Bengali' },
  { code: 'bs', name: 'Bosnian' },
  { code: 'bg', name: 'Bulgarian' },
  { code: 'ca', name: 'Catalan' },
  { code: 'zh', name: 'Chinese (Simplified)' },
  { code: 'zh-TW', name: 'Chinese (Traditional)' },
  { code: 'hr', name: 'Croatian' },
  { code: 'cs', name: 'Czech' },
  { code: 'da', name: 'Danish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'en', name: 'English' },
  { code: 'et', name: 'Estonian' },
  { code: 'fi', name: 'Finnish' },
  { code: 'fr', name: 'French' },
  { code: 'gl', name: 'Galician' },
  { code: 'ka', name: 'Georgian' },
  { code: 'de', name: 'German' },
  { code: 'el', name: 'Greek' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'he', name: 'Hebrew' },
  { code: 'hi', name: 'Hindi' },
  { code: 'hu', name: 'Hungarian' },
  { code: 'is', name: 'Icelandic' },
  { code: 'id', name: 'Indonesian' },
  { code: 'ga', name: 'Irish' },
  { code: 'it', name: 'Italian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'kn', name: 'Kannada' },
  { code: 'kk', name: 'Kazakh' },
  { code: 'km', name: 'Khmer' },
  { code: 'ko', name: 'Korean' },
  { code: 'lo', name: 'Lao' },
  { code: 'lv', name: 'Latvian' },
  { code: 'lt', name: 'Lithuanian' },
  { code: 'mk', name: 'Macedonian' },
  { code: 'ms', name: 'Malay' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'mt', name: 'Maltese' },
  { code: 'mr', name: 'Marathi' },
  { code: 'mn', name: 'Mongolian' },
  { code: 'ne', name: 'Nepali' },
  { code: 'no', name: 'Norwegian' },
  { code: 'fa', name: 'Persian' },
  { code: 'pl', name: 'Polish' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'ro', name: 'Romanian' },
  { code: 'ru', name: 'Russian' },
  { code: 'sr', name: 'Serbian' },
  { code: 'sk', name: 'Slovak' },
  { code: 'sl', name: 'Slovenian' },
  { code: 'es', name: 'Spanish' },
  { code: 'sw', name: 'Swahili' },
  { code: 'sv', name: 'Swedish' },
  { code: 'tl', name: 'Tagalog' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'th', name: 'Thai' },
  { code: 'tr', name: 'Turkish' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ur', name: 'Urdu' },
  { code: 'uz', name: 'Uzbek' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'cy', name: 'Welsh' },
  { code: 'yi', name: 'Yiddish' },
];

function langName(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.name ?? code;
}

// ─── LanguageMultiSelect (P2-05, Option Studio) ───────────────────────────────

interface LanguageMultiSelectProps {
  name: string;
  label?: string;
  defaultValue?: string; // newline-separated codes
  hint?: string;
  onChange?: () => void;
}

export function LanguageMultiSelect({
  name,
  label = 'Languages',
  defaultValue = '',
  hint,
  onChange,
}: LanguageMultiSelectProps) {
  const [selected, setSelected] = useState<string[]>(() =>
    defaultValue
      .split('\n')
      .map((c) => c.trim())
      .filter(Boolean)
  );
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = LANGUAGES.filter(
    (l) =>
      !selected.includes(l.code) &&
      (l.code.toLowerCase().includes(query.toLowerCase()) ||
        l.name.toLowerCase().includes(query.toLowerCase()))
  ).slice(0, 10);

  function addLang(code: string) {
    setSelected((prev) => {
      if (prev.includes(code)) return prev;
      const next = [...prev, code];
      onChange?.();
      return next;
    });
    setQuery('');
    setOpen(false);
    inputRef.current?.focus();
  }

  function removeLang(code: string) {
    setSelected((prev) => {
      const next = prev.filter((c) => c !== code);
      onChange?.();
      return next;
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && suggestions.length > 0) {
      e.preventDefault();
      addLang(suggestions[0].code);
    }
    if (e.key === 'Backspace' && !query && selected.length > 0) {
      removeLang(selected[selected.length - 1]);
    }
  }

  return (
    <div className="lang-ms-field">
      <label className="lang-ms-label">
        <span>{label}</span>
        {hint && <p className="field-hint">{hint}</p>}
      </label>

      <input type="hidden" name={name} value={selected.join('\n')} />

      <div className="lang-ms-box" onClick={() => inputRef.current?.focus()}>
        {selected.map((code) => (
          <span key={code} className="lang-ms-chip">
            <span className="lang-ms-chip-code">{code}</span>
            <span className="lang-ms-chip-name">{langName(code)}</span>
            <button
              type="button"
              className="lang-ms-chip-remove"
              onClick={(e) => {
                e.stopPropagation();
                removeLang(code);
              }}
              aria-label={`Remove ${langName(code)}`}
            >
              ×
            </button>
          </span>
        ))}
        <div className="lang-ms-input-wrap">
          <input
            ref={inputRef}
            type="text"
            className="lang-ms-input"
            placeholder={selected.length === 0 ? 'Type to search languages…' : ''}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={handleKeyDown}
            aria-label="Search languages"
            autoComplete="off"
          />
        </div>
      </div>

      {open && suggestions.length > 0 && (
        <ul className="lang-ms-dropdown" role="listbox" aria-label="Language suggestions">
          {suggestions.map((l) => (
            <li key={l.code} role="option" aria-selected="false">
              <button
                type="button"
                className="lang-ms-option"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addLang(l.code);
                }}
              >
                <span className="lang-ms-option-code">{l.code}</span>
                <span className="lang-ms-option-name">{l.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── LanguageCoverageMatrix (P2-04, Tour Studio) ──────────────────────────────

interface LanguageCoverageMatrixProps {
  /** Hidden input name for guide (in-person) languages. */
  guideName: string;
  /** Hidden input name for audio guide languages. */
  audioName: string;
  /** Hidden input name for written guide languages. */
  writtenName: string;
  label?: string;
  hint?: string;
  defaultGuide?: string; // newline-separated codes
  defaultAudio?: string;
  defaultWritten?: string;
  onChange?: () => void;
}

type DeliveryMode = 'guide' | 'audio' | 'written';

const MODE_LABELS: Record<DeliveryMode, string> = {
  guide: 'In-person guide',
  audio: 'Audio guide',
  written: 'Written material',
};

interface LangMatrix {
  [code: string]: {
    guide: boolean;
    audio: boolean;
    written: boolean;
  };
}

function parseToSet(raw: string): string[] {
  return raw
    .split('\n')
    .map((c) => c.trim())
    .filter(Boolean);
}

function buildMatrix(guide: string[], audio: string[], written: string[]): LangMatrix {
  const codes = [...new Set([...guide, ...audio, ...written])];
  const matrix: LangMatrix = {};
  for (const code of codes) {
    matrix[code] = {
      guide: guide.includes(code),
      audio: audio.includes(code),
      written: written.includes(code),
    };
  }
  return matrix;
}

export function LanguageCoverageMatrix({
  guideName,
  audioName,
  writtenName,
  label = 'Language coverage',
  hint,
  defaultGuide = '',
  defaultAudio = '',
  defaultWritten = '',
  onChange,
}: LanguageCoverageMatrixProps) {
  const [matrix, setMatrix] = useState<LangMatrix>(() =>
    buildMatrix(parseToSet(defaultGuide), parseToSet(defaultAudio), parseToSet(defaultWritten))
  );
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const allCodes = Object.keys(matrix);

  const suggestions = LANGUAGES.filter(
    (l) =>
      !allCodes.includes(l.code) &&
      (l.code.toLowerCase().includes(query.toLowerCase()) ||
        l.name.toLowerCase().includes(query.toLowerCase()))
  ).slice(0, 8);

  function addLanguage(code: string) {
    setMatrix((prev) => ({
      ...prev,
      [code]: { guide: true, audio: false, written: false },
    }));
    setQuery('');
    setDropdownOpen(false);
    onChange?.();
    inputRef.current?.focus();
  }

  function removeLanguage(code: string) {
    setMatrix((prev) => {
      const next = { ...prev };
      delete next[code];
      onChange?.();
      return next;
    });
  }

  function toggleCell(code: string, mode: DeliveryMode) {
    setMatrix((prev) => ({
      ...prev,
      [code]: { ...prev[code], [mode]: !prev[code][mode] },
    }));
    onChange?.();
  }

  // Derive serialized outputs
  const guideOut = allCodes.filter((c) => matrix[c].guide).join('\n');
  const audioOut = allCodes.filter((c) => matrix[c].audio).join('\n');
  const writtenOut = allCodes.filter((c) => matrix[c].written).join('\n');

  return (
    <div className="lcm-field">
      <div className="lcm-label-row">
        <span className="lcm-label">{label}</span>
        {hint && <p className="field-hint">{hint}</p>}
      </div>

      {/* Serialized hidden inputs */}
      <input type="hidden" name={guideName} value={guideOut} />
      <input type="hidden" name={audioName} value={audioOut} />
      <input type="hidden" name={writtenName} value={writtenOut} />

      {/* Add language typeahead */}
      <div className="lcm-add-row">
        <div className="lcm-add-wrap">
          <input
            ref={inputRef}
            type="text"
            className="lcm-add-input"
            placeholder="Add language (type code or name)…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            onFocus={() => setDropdownOpen(true)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions.length > 0) {
                e.preventDefault();
                addLanguage(suggestions[0].code);
              }
            }}
            aria-label="Add language"
            autoComplete="off"
          />
          {dropdownOpen && suggestions.length > 0 && (
            <ul className="lcm-dropdown" role="listbox">
              {suggestions.map((l) => (
                <li key={l.code} role="option" aria-selected="false">
                  <button
                    type="button"
                    className="lcm-option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addLanguage(l.code);
                    }}
                  >
                    <span className="lcm-option-code">{l.code}</span>
                    <span className="lcm-option-name">{l.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Matrix table */}
      {allCodes.length > 0 ? (
        <div className="lcm-table-wrap">
          <table className="lcm-table" aria-label="Language coverage matrix">
            <caption className="sr-only">Language coverage matrix table</caption>
            <thead>
              <tr>
                <th scope="col" className="lcm-th-lang">
                  Language
                </th>
                {(Object.keys(MODE_LABELS) as DeliveryMode[]).map((mode) => (
                  <th key={mode} scope="col" className="lcm-th-mode" title={MODE_LABELS[mode]}>
                    {MODE_LABELS[mode]}
                  </th>
                ))}
                <th scope="col" className="lcm-th-remove">
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {allCodes.map((code) => (
                <tr key={code} className="lcm-row">
                  <td className="lcm-td-lang">
                    <span className="lcm-lang-code">{code}</span>
                    <span className="lcm-lang-name">{langName(code)}</span>
                  </td>
                  {(Object.keys(MODE_LABELS) as DeliveryMode[]).map((mode) => (
                    <td key={mode} className="lcm-td-check">
                      <input
                        type="checkbox"
                        checked={matrix[code][mode]}
                        onChange={() => toggleCell(code, mode)}
                        aria-label={`${langName(code)} – ${MODE_LABELS[mode]}`}
                        className="lcm-checkbox"
                      />
                    </td>
                  ))}
                  <td className="lcm-td-remove">
                    <button
                      type="button"
                      className="lcm-remove-btn"
                      onClick={() => removeLanguage(code)}
                      aria-label={`Remove ${langName(code)}`}
                      title="Remove language"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="lcm-empty">No languages added. Use the search above to add one.</div>
      )}
    </div>
  );
}
