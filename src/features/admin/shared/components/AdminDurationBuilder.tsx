'use client';

import { Clock } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface AdminDurationBuilderProps {
  /** Raw duration value (e.g., "2h", "30 min", "1d") */
  value: string;
  /** Callback with formatted duration string */
  onChange: (duration: string) => void;
  /** Field label */
  label?: string;
  /** Whether to show days unit */
  showDays?: boolean;
  /** Helper text */
  helperText?: string;
  /** Unique ID */
  id?: string;
}

/**
 * Parse a duration string into numeric + unit
 */
function parseDuration(value: string): { numeric: number; unit: string } {
  const trimmed = value.trim();
  if (!trimmed) return { numeric: 0, unit: 'minutes' };

  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(min|minutes?|hrs?|hours?|days?|d)$/i);
  if (match) {
    const num = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    if (unit.startsWith('min')) return { numeric: num, unit: 'minutes' };
    if (unit.startsWith('h')) return { numeric: num, unit: 'hours' };
    if (unit.startsWith('d')) return { numeric: num, unit: 'days' };
  }

  // Try just a number
  const num = parseFloat(trimmed);
  if (Number.isFinite(num)) return { numeric: num, unit: 'minutes' };

  return { numeric: 0, unit: 'minutes' };
}

/**
 * Format numeric + unit back to a duration string
 */
function formatDuration(numeric: number, unit: string): string {
  if (!numeric || numeric <= 0) return '';
  switch (unit) {
    case 'minutes':
      return `${numeric} min`;
    case 'hours':
      return `${numeric}h`;
    case 'days':
      return `${numeric}d`;
    default:
      return `${numeric} min`;
  }
}

/**
 * Shared duration builder component for admin editors.
 *
 * Replaces single text input with structured numeric + unit inputs.
 * Outputs the same string format the public site expects (e.g., "2h", "30 min", "1d").
 */
export function AdminDurationBuilder({
  value,
  onChange,
  label = 'Duration',
  showDays = true,
  helperText = 'Enter the typical duration guests should expect.',
  id,
}: AdminDurationBuilderProps) {
  const parsed = parseDuration(value);
  const fieldId = id ?? 'admin-duration';

  const handleNumericChange = (newValue: string) => {
    const num = parseFloat(newValue) || 0;
    onChange(formatDuration(num, parsed.unit));
  };

  const handleUnitChange = (newUnit: string) => {
    onChange(formatDuration(parsed.numeric, newUnit));
  };

  return (
    <div className="space-y-2">
      <div className="space-y-1">
        <Label htmlFor={fieldId} className="flex items-center gap-2">
          <Clock className="size-4 text-slate-500" />
          {label}
        </Label>
        {helperText && <p className="text-muted-foreground text-sm">{helperText}</p>}
      </div>

      <div className="flex gap-2">
        <Input
          id={`${fieldId}-numeric`}
          type="number"
          min="0"
          step="any"
          value={parsed.numeric || ''}
          onChange={(e) => handleNumericChange(e.target.value)}
          placeholder="30"
          className="w-28"
        />

        <Select value={parsed.unit} onValueChange={handleUnitChange}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="minutes">Minutes</SelectItem>
            <SelectItem value="hours">Hours</SelectItem>
            {showDays && <SelectItem value="days">Days</SelectItem>}
          </SelectContent>
        </Select>

        {/* Live preview */}
        {value && (
          <div className="flex items-center rounded-md border bg-slate-50 px-3 text-sm font-medium text-slate-700">
            {value}
          </div>
        )}
      </div>
    </div>
  );
}
