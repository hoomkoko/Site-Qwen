'use client';

import { useCallback, useId, useRef, useState } from 'react';

interface TagChipInputProps {
  name: string;
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
  allowFreeEntry?: boolean;
  maxTags?: number;
  placeholder?: string;
  label?: string;
}

export function TagChipInput({
  name,
  value: tags,
  onChange,
  suggestions = [],
  allowFreeEntry = true,
  maxTags,
  placeholder = 'Add tag…',
}: TagChipInputProps) {
  const id = useId();
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredSuggestions = suggestions.filter(
    (s) => s.toLowerCase().includes(input.toLowerCase()) && !tags.includes(s)
  );

  const addTag = useCallback(
    (tag: string) => {
      const trimmed = tag.trim();
      if (!trimmed || tags.includes(trimmed)) return;
      if (maxTags !== undefined && tags.length >= maxTags) return;
      onChange([...tags, trimmed]);
      setInput('');
      setShowSuggestions(false);
    },
    [tags, onChange, maxTags]
  );

  const removeTag = useCallback(
    (tag: string) => {
      onChange(tags.filter((t) => t !== tag));
    },
    [tags, onChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (allowFreeEntry && input.trim()) addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  const canAdd = maxTags === undefined || tags.length < maxTags;

  return (
    <div className="tci-root">
      {/* Hidden input carrying newline-joined values for the server action */}
      <input type="hidden" name={name} value={tags.join('\n')} />

      <div
        className="tci-field"
        onClick={() => inputRef.current?.focus()}
        role="group"
        aria-labelledby={`${id}-label`}
      >
        {tags.map((tag) => (
          <span key={tag} className="tci-chip">
            {tag}
            <button
              type="button"
              className="tci-chip-remove"
              aria-label={`Remove ${tag}`}
              onClick={(e) => {
                e.stopPropagation();
                removeTag(tag);
              }}
            >
              ×
            </button>
          </span>
        ))}

        {canAdd && (
          <div className="tci-input-wrap">
            <input
              ref={inputRef}
              id={`${id}-input`}
              type="text"
              className="tci-input"
              value={input}
              placeholder={tags.length === 0 ? placeholder : ''}
              onChange={(e) => {
                setInput(e.target.value);
                setShowSuggestions(true);
              }}
              onKeyDown={handleKeyDown}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              autoComplete="off"
            />
            {showSuggestions && filteredSuggestions.length > 0 && (
              <ul className="tci-suggestions" role="listbox">
                {filteredSuggestions.slice(0, 8).map((s) => (
                  <li
                    key={s}
                    role="option"
                    aria-selected={false}
                    className="tci-suggestion-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(s);
                    }}
                  >
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {maxTags !== undefined && (
        <p className="tci-counter">
          {tags.length}/{maxTags}
        </p>
      )}
    </div>
  );
}
