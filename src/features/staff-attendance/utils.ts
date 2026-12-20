import type { SMSTimeValue } from '@/components/forms';
import type { SMSBadgeVariant } from '@/components/ui';
import type { AttendanceStatus } from './types';

export function getTodayYmd(): string {
  return new Date().toISOString().split('T')[0] ?? '';
}

export function getMonthStartYmd(): string {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().split('T')[0] ?? '';
}

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseYmd(ymd?: string | null): Date {
  if (!ymd) return new Date();
  const datePart = ymd.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (y === undefined || m === undefined || d === undefined || !y || !m || !d) {
    return new Date();
  }
  return new Date(y, m - 1, d);
}

export function toTimeValue(hhmm: string): SMSTimeValue {
  const [hh, mm] = hhmm.split(':').map(Number);
  return {
    hours: hh !== undefined && Number.isFinite(hh) ? hh : 9,
    minutes: mm !== undefined && Number.isFinite(mm) ? mm : 0,
  };
}

export function fromTimeValue(val: SMSTimeValue): string {
  const hh = String(val.hours).padStart(2, '0');
  const mm = String(val.minutes).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeIso(iso?: string | null, emptyLabel = '—'): string {
  if (!iso) return emptyLabel;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return emptyLabel;
  return parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatMinutesAsDuration(minutes?: number | null, emptyLabel = '—'): string {
  if (minutes === null || minutes === undefined) return emptyLabel;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export function formatDisplayDate(isoOrYmd?: string | null): string {
  if (!isoOrYmd) return '—';
  const parsed = new Date(isoOrYmd);
  if (Number.isNaN(parsed.getTime())) return isoOrYmd;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getAttendanceStatusBadge(
  status?: AttendanceStatus | string | null,
): { label: string; variant: SMSBadgeVariant } {
  switch (status) {
    case 'present':
      return { label: 'Present', variant: 'success' };
    case 'late':
      return { label: 'Late', variant: 'warning' };
    case 'early_exit':
      return { label: 'Early Exit', variant: 'warning' };
    case 'half_day':
      return { label: 'Half Day', variant: 'warning' };
    case 'absent':
      return { label: 'Absent', variant: 'danger' };
    case 'on_leave':
      return { label: 'On Leave', variant: 'info' };
    case 'holiday':
      return { label: 'Holiday', variant: 'neutral' };
    default:
      return { label: status ? String(status) : 'Unknown', variant: 'neutral' };
  }
}

export const ATTENDANCE_MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export const ATTENDANCE_YEAR_OPTIONS = [2024, 2025, 2026, 2027].map((y) => ({
  value: String(y),
  label: String(y),
}));
