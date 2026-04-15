'use client';

import { useId, useRef, useState } from 'react';

interface TagChipInputProps {
  /** Form field name — maps to the hidden input (newline-separated value) */
  name: string;
  label: string;
  defaultValue?: string; // newline-separated
  placeholder?: string;
  hint?: string;
  allowFreeEntry?: boolean;
  maxTags?: number;
  onChange?: () => void;
}

function parseTagString(raw: string): string[] {
  return raw
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean);
}

function serializeTags(tags: string[]): string {
  return tags.join('\n');
}

export function TagChipInput({
  name,
  label,
  defaultValue = '',
  placeholder = 'Type and press Enter to add…',
  hint,
  maxTags,
  onChange,
}: TagChipInputProps) {
  const [tags, setTags] = useState<string[]>(() => parseTagString(defaultValue));
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  function addTag(value: string) {
    const trimmed = value.trim().replace(/,$/, '').trim();
    if (!trimmed) return;
    if (tags.includes(trimmed)) return;
    if (maxTags && tags.length >= maxTags) return;
    const next = [...tags, trimmed];
    setTags(next);
    setInputValue('');
    onChange?.();
  }

  function removeTag(index: number) {
    const next = tags.filter((_, i) => i !== index);
    setTags(next);
    onChange?.();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  }

  function handleBlur() {
    if (inputValue.trim()) {
      addTag(inputValue);
    }
  }

  return (
    <div className="tag-chip-input-field">
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      {hint && <p className="field-hint">{hint}</p>}
      {/* Hidden input carries the serialized value for the form action */}
      <input type="hidden" name={name} value={serializeTags(tags)} />
      <div className="tag-chip-input-box" onClick={() => inputRef.current?.focus()}>
        {tags.map((tag, i) => (
          <span key={i} className="tag-chip">
            {tag}
            <button
              type="button"
              className="tag-chip-remove"
              onClick={(e) => {
                e.stopPropagation();
                removeTag(i);
              }}
              aria-label={`Remove tag: ${tag}`}
            >
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none" aria-hidden="true">
                <path
                  d="M1 1L7 7M7 1L1 7"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          className="tag-chip-input-text"
          value={inputValue}
          placeholder={tags.length === 0 ? placeholder : ''}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          disabled={!!(maxTags && tags.length >= maxTags)}
        />
      </div>
      {maxTags && (
        <p className="field-hint">
          {tags.length}/{maxTags} tags
        </p>
      )}
    </div>
  );
}
