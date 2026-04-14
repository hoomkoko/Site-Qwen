'use client';

import { useCallback, useState } from 'react';

interface TimeSlotListProps {
  name: string;
  value: string[];
  onChange: (slots: string[]) => void;
}

export function TimeSlotList({ name, value: slots, onChange }: TimeSlotListProps) {
  const [pending, setPending] = useState('');

  const add = useCallback(() => {
    const t = pending.trim();
    if (!t || slots.includes(t)) return;
    onChange([...slots, t].sort());
    setPending('');
  }, [pending, slots, onChange]);

  const remove = useCallback(
    (slot: string) => onChange(slots.filter((s) => s !== slot)),
    [slots, onChange]
  );

  return (
    <div className="tsl-root">
      <input type="hidden" name={name} value={slots.join('\n')} />

      {slots.length === 0 && <p className="irt-empty">No time slots defined.</p>}

      {slots.length > 0 && (
        <div className="tsl-chips">
          {slots.map((slot) => (
            <span key={slot} className="tci-chip">
              {slot}
              <button
                type="button"
                className="tci-chip-remove"
                aria-label={`Remove ${slot}`}
                onClick={() => remove(slot)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="tsl-add-row">
        <input
          type="time"
          className="irt-input tsl-time-input"
          value={pending}
          onChange={(e) => setPending(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          aria-label="New time slot"
        />
        <button type="button" className="irt-add-btn" onClick={add}>
          + Add slot
        </button>
      </div>
    </div>
  );
}
