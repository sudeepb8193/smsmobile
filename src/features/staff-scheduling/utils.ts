import type { SMSTimeValue } from '@/components/forms';
import type { ShiftColorTag } from './types';

export const DAY_OPTIONS = [
  { index: 1, name: 'Monday', short: 'Mon' },
  { index: 2, name: 'Tuesday', short: 'Tue' },
  { index: 3, name: 'Wednesday', short: 'Wed' },
  { index: 4, name: 'Thursday', short: 'Thu' },
  { index: 5, name: 'Friday', short: 'Fri' },
  { index: 6, name: 'Saturday', short: 'Sat' },
  { index: 0, name: 'Sunday', short: 'Sun' },
] as const;

export const DAY_NAME_MAP: Record<number, string> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

export const SHIFT_COLOR_HEX: Record<ShiftColorTag, string> = {
  blue: '#3B82F6',
  green: '#10B981',
  amber: '#F59E0B',
  purple: '#8B5CF6',
  rose: '#F43F5E',
  teal: '#14B8A6',
  indigo: '#6366F1',
  cyan: '#06B6D4',
  emerald: '#10B981',
  default: '#64748B',
};

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseYmd(ymd?: string | null): Date | null {
  if (!ymd) return null;
  const parts = ymd.split('-').map((p) => Number(p));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0]!, parts[1]! - 1, parts[2]!);
}

export function getInitialMonday(baseDate: Date = new Date()): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  return toYmd(copy);
}

export function shiftYmd(ymd: string, daysDelta: number): string {
  const parsed = parseYmd(ymd) ?? new Date();
  parsed.setDate(parsed.getDate() + daysDelta);
  return toYmd(parsed);
}

export function toTimeValue(timeStr?: string | null): SMSTimeValue | null {
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  const hours = Number(parts[0]);
  const minutes = Number(parts[1] ?? 0);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return { hours, minutes };
}

export function fromTimeValue(val: SMSTimeValue): string {
  return `${String(val.hours).padStart(2, '0')}:${String(val.minutes).padStart(2, '0')}`;
}

export function formatTime12Short(timeStr?: string | null): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  let h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h || 12;
  const mPart = m > 0 ? `:${String(m).padStart(2, '0')}` : '';
  return `${h}${mPart} ${ampm}`;
}

export function formatTime12Full(timeStr?: string | null): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':');
  let h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatWeekDisplay(startDateStr: string): string {
  const start = parseYmd(startDateStr);
  if (!start) return startDateStr;
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const startMonth = start.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' });
  if (startMonth === endMonth) {
    return `${startMonth} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
}

export function formatDateShort(dateStr?: string | null): string {
  if (!dateStr) return '';
  const parsed = parseYmd(dateStr) ?? new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
