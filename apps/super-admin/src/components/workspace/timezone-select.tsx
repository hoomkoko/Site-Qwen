'use client';

// Common IANA timezone list grouped by UTC offset
const TIMEZONES = [
  { value: 'UTC', label: 'UTC (UTC+0)' },
  { value: 'Europe/London', label: 'London (UTC+0/+1)' },
  { value: 'Europe/Paris', label: 'Paris / Berlin / Rome (UTC+1/+2)' },
  { value: 'Europe/Berlin', label: 'Berlin (UTC+1/+2)' },
  { value: 'Europe/Rome', label: 'Rome (UTC+1/+2)' },
  { value: 'Europe/Madrid', label: 'Madrid (UTC+1/+2)' },
  { value: 'Europe/Amsterdam', label: 'Amsterdam (UTC+1/+2)' },
  { value: 'Europe/Athens', label: 'Athens / Helsinki (UTC+2/+3)' },
  { value: 'Europe/Istanbul', label: 'Istanbul (UTC+3)' },
  { value: 'Europe/Moscow', label: 'Moscow (UTC+3)' },
  { value: 'Asia/Dubai', label: 'Dubai (UTC+4)' },
  { value: 'Asia/Karachi', label: 'Karachi (UTC+5)' },
  { value: 'Asia/Kolkata', label: 'Mumbai / Kolkata (UTC+5:30)' },
  { value: 'Asia/Dhaka', label: 'Dhaka (UTC+6)' },
  { value: 'Asia/Bangkok', label: 'Bangkok / Jakarta (UTC+7)' },
  { value: 'Asia/Singapore', label: 'Singapore / KL (UTC+8)' },
  { value: 'Asia/Shanghai', label: 'Shanghai / Beijing (UTC+8)' },
  { value: 'Asia/Tokyo', label: 'Tokyo / Seoul (UTC+9)' },
  { value: 'Australia/Sydney', label: 'Sydney (UTC+10/+11)' },
  { value: 'Pacific/Auckland', label: 'Auckland (UTC+12/+13)' },
  { value: 'Pacific/Honolulu', label: 'Honolulu (UTC-10)' },
  { value: 'America/Anchorage', label: 'Anchorage (UTC-9/-8)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles / Seattle (UTC-8/-7)' },
  { value: 'America/Denver', label: 'Denver (UTC-7/-6)' },
  { value: 'America/Chicago', label: 'Chicago (UTC-6/-5)' },
  { value: 'America/New_York', label: 'New York / Miami (UTC-5/-4)' },
  { value: 'America/Toronto', label: 'Toronto (UTC-5/-4)' },
  { value: 'America/Sao_Paulo', label: 'São Paulo (UTC-3)' },
  { value: 'America/Buenos_Aires', label: 'Buenos Aires (UTC-3)' },
  { value: 'America/Mexico_City', label: 'Mexico City (UTC-6/-5)' },
  { value: 'America/Bogota', label: 'Bogotá (UTC-5)' },
  { value: 'Africa/Cairo', label: 'Cairo (UTC+2)' },
  { value: 'Africa/Nairobi', label: 'Nairobi (UTC+3)' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (UTC+2)' },
];

interface TimezoneSelectProps {
  name: string;
  value: string;
  onChange: (tz: string) => void;
}

export function TimezoneSelect({ name, value, onChange }: TimezoneSelectProps) {
  // If current value is not in our list, show it as an extra option
  const inList = TIMEZONES.some((tz) => tz.value === value);

  return (
    <select
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="irt-select"
    >
      <option value="">— Select timezone —</option>
      {!inList && value && <option value={value}>{value} (current)</option>}
      {TIMEZONES.map((tz) => (
        <option key={tz.value} value={tz.value}>
          {tz.label}
        </option>
      ))}
    </select>
  );
}
