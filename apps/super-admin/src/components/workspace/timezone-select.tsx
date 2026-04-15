'use client';

// Common IANA timezones with UTC offset labels.
// Covers most of the world without shipping a full TZ database.
const TIMEZONES: { value: string; label: string }[] = [
  { value: 'Pacific/Midway', label: '(UTC-11:00) Midway Island' },
  { value: 'Pacific/Honolulu', label: '(UTC-10:00) Hawaii' },
  { value: 'America/Anchorage', label: '(UTC-09:00) Alaska' },
  { value: 'America/Los_Angeles', label: '(UTC-08:00) Pacific Time (US & Canada)' },
  { value: 'America/Denver', label: '(UTC-07:00) Mountain Time (US & Canada)' },
  { value: 'America/Phoenix', label: '(UTC-07:00) Arizona (no DST)' },
  { value: 'America/Chicago', label: '(UTC-06:00) Central Time (US & Canada)' },
  { value: 'America/Mexico_City', label: '(UTC-06:00) Mexico City' },
  { value: 'America/New_York', label: '(UTC-05:00) Eastern Time (US & Canada)' },
  { value: 'America/Bogota', label: '(UTC-05:00) Bogota, Lima, Quito' },
  { value: 'America/Halifax', label: '(UTC-04:00) Atlantic Time (Canada)' },
  { value: 'America/Caracas', label: '(UTC-04:30) Caracas' },
  { value: 'America/Sao_Paulo', label: '(UTC-03:00) Brasilia' },
  { value: 'America/Buenos_Aires', label: '(UTC-03:00) Buenos Aires' },
  { value: 'Atlantic/South_Georgia', label: '(UTC-02:00) Mid-Atlantic' },
  { value: 'Atlantic/Azores', label: '(UTC-01:00) Azores' },
  { value: 'UTC', label: '(UTC+00:00) UTC' },
  { value: 'Europe/London', label: '(UTC+00:00) London, Dublin, Lisbon' },
  { value: 'Europe/Paris', label: '(UTC+01:00) Paris, Madrid, Rome, Berlin' },
  { value: 'Europe/Amsterdam', label: '(UTC+01:00) Amsterdam, Brussels, Copenhagen' },
  { value: 'Europe/Warsaw', label: '(UTC+01:00) Warsaw, Prague, Budapest' },
  { value: 'Africa/Cairo', label: '(UTC+02:00) Cairo, Athens, Helsinki' },
  { value: 'Europe/Kiev', label: '(UTC+02:00) Kyiv, Bucharest, Sofia' },
  { value: 'Africa/Johannesburg', label: '(UTC+02:00) Johannesburg, Harare' },
  { value: 'Europe/Moscow', label: '(UTC+03:00) Moscow, St. Petersburg' },
  { value: 'Asia/Riyadh', label: '(UTC+03:00) Riyadh, Kuwait, Baghdad' },
  { value: 'Asia/Tehran', label: '(UTC+03:30) Tehran' },
  { value: 'Asia/Dubai', label: '(UTC+04:00) Abu Dhabi, Dubai, Muscat' },
  { value: 'Asia/Kabul', label: '(UTC+04:30) Kabul' },
  { value: 'Asia/Karachi', label: '(UTC+05:00) Islamabad, Karachi, Tashkent' },
  { value: 'Asia/Kolkata', label: '(UTC+05:30) Mumbai, Kolkata, New Delhi' },
  { value: 'Asia/Kathmandu', label: '(UTC+05:45) Kathmandu' },
  { value: 'Asia/Dhaka', label: '(UTC+06:00) Dhaka, Almaty' },
  { value: 'Asia/Rangoon', label: '(UTC+06:30) Yangon (Rangoon)' },
  { value: 'Asia/Bangkok', label: '(UTC+07:00) Bangkok, Hanoi, Jakarta' },
  { value: 'Asia/Shanghai', label: '(UTC+08:00) Beijing, Shanghai, Hong Kong' },
  { value: 'Asia/Singapore', label: '(UTC+08:00) Singapore, Kuala Lumpur' },
  { value: 'Asia/Taipei', label: '(UTC+08:00) Taipei' },
  { value: 'Asia/Tokyo', label: '(UTC+09:00) Tokyo, Seoul, Osaka' },
  { value: 'Australia/Adelaide', label: '(UTC+09:30) Adelaide' },
  { value: 'Australia/Darwin', label: '(UTC+09:30) Darwin' },
  { value: 'Australia/Sydney', label: '(UTC+10:00) Sydney, Melbourne, Brisbane' },
  { value: 'Pacific/Guam', label: '(UTC+10:00) Guam, Port Moresby' },
  { value: 'Asia/Vladivostok', label: '(UTC+10:00) Vladivostok' },
  { value: 'Pacific/Auckland', label: '(UTC+12:00) Auckland, Wellington' },
  { value: 'Pacific/Fiji', label: '(UTC+12:00) Fiji, Marshall Islands' },
];

interface TimezoneSelectProps {
  name: string;
  label?: string;
  defaultValue?: string;
  hint?: string;
  onChange?: () => void;
}

export function TimezoneSelect({
  name,
  label = 'Schedule timezone',
  defaultValue = '',
  hint,
  onChange,
}: TimezoneSelectProps) {
  return (
    <label className="field">
      <span>{label}</span>
      {hint && <p className="field-hint">{hint}</p>}
      <select name={name} defaultValue={defaultValue || 'UTC'} onChange={onChange}>
        {TIMEZONES.map((tz) => (
          <option key={tz.value} value={tz.value}>
            {tz.label}
          </option>
        ))}
      </select>
    </label>
  );
}
