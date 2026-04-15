'use client';

import { useState } from 'react';

function parseSlots(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function serializeSlots(slots: string[]): string {
  return slots.join('\n');
}

/** Validates HH:MM format */
function isValidTime(val: string): boolean {
  return /^\d{2}:\d{2}$/.test(val);
}

interface TimeSlotListProps {
  name: string;
  label?: string;
  defaultValue?: string; // newline-separated
  hint?: string;
  onChange?: () => void;
}

export function TimeSlotList({
  name,
  label = 'Time slots',
  defaultValue = '',
  hint,
  onChange,
}: TimeSlotListProps) {
  const [slots, setSlots] = useState<string[]>(() => parseSlots(defaultValue));
  const [newSlot, setNewSlot] = useState('');

  function addSlot() {
    const val = newSlot.trim();
    if (!val || !isValidTime(val)) return;
    if (slots.includes(val)) {
      setNewSlot('');
      return;
    }
    // Insert in sorted order
    const next = [...slots, val].sort();
    setSlots(next);
    setNewSlot('');
    onChange?.();
  }

  function removeSlot(index: number) {
    const next = slots.filter((_, i) => i !== index);
    setSlots(next);
    onChange?.();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSlot();
    }
  }

  return (
    <div className="time-slot-list-field">
      <span className="time-slot-list-label">{label}</span>
      {hint && <p className="field-hint">{hint}</p>}
      <input type="hidden" name={name} value={serializeSlots(slots)} />

      <div className="time-slot-list-add-row">
        <input
          type="time"
          className="time-slot-list-input"
          value={newSlot}
          onChange={(e) => setNewSlot(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Add time slot"
        />
        <button type="button" className="time-slot-list-add-btn" onClick={addSlot}>
          Add slot
        </button>
      </div>

      {slots.length > 0 ? (
        <div className="time-slot-list-chips">
          {slots.map((slot, i) => (
            <span key={i} className="time-slot-chip">
              {slot}
              <button
                type="button"
                className="time-slot-chip-remove"
                onClick={() => removeSlot(i)}
                aria-label={`Remove slot ${slot}`}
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
        </div>
      ) : (
        <p className="field-hint time-slot-list-empty">
          No time slots configured. Add slots using the time picker above.
        </p>
      )}
    </div>
  );
}
