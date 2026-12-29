import type { SMSBadgeVariant } from '@/components/ui/SMSBadge';
import type {
  AppointmentServiceStatus,
  AppointmentStatus,
  BookingSource,
  CancellationReason,
} from '../types';

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; variant: SMSBadgeVariant }
> = {
  pending: { label: 'Pending', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  checked_in: { label: 'Checked In', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'gold' },
  completed: { label: 'Completed', variant: 'primary' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  no_show: { label: 'No-Show', variant: 'neutral' },
};

export const APPOINTMENT_STATUS_OPTIONS: {
  value: AppointmentStatus;
  label: string;
}[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No-Show' },
];

export const LINE_ITEM_STATUS_META: Record<
  AppointmentServiceStatus,
  { label: string; variant: SMSBadgeVariant }
> = {
  scheduled: { label: 'Scheduled', variant: 'neutral' },
  in_progress: { label: 'In Progress', variant: 'gold' },
  completed: { label: 'Completed', variant: 'success' },
  skipped: { label: 'Skipped', variant: 'warning' },
};

export const BOOKING_SOURCE_META: Record<
  BookingSource,
  { label: string; variant: SMSBadgeVariant }
> = {
  online_portal: { label: 'Online Portal', variant: 'info' },
  walk_in: { label: 'Walk-In', variant: 'success' },
  phone: { label: 'Phone', variant: 'warning' },
  staff_booked: { label: 'Staff Booked', variant: 'primary' },
};

export const BOOKING_SOURCE_OPTIONS: {
  value: BookingSource;
  label: string;
}[] = [
  { value: 'staff_booked', label: 'Staff Booked' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'phone', label: 'Phone Call' },
  { value: 'online_portal', label: 'Online Portal' },
];

export const STAFF_BOOKING_SOURCE_OPTIONS: {
  value: 'staff_booked' | 'walk_in' | 'phone';
  label: string;
}[] = [
  { value: 'staff_booked', label: 'Staff Booked' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'phone', label: 'Phone Call' },
];

export const CANCELLATION_REASON_OPTIONS: {
  value: CancellationReason;
  label: string;
}[] = [
  { value: 'customer_request', label: 'Customer Request' },
  { value: 'staff_unavailable', label: 'Staff Unavailable' },
  { value: 'duplicate_booking', label: 'Duplicate Booking' },
  { value: 'other', label: 'Other' },
];

export const TERMINAL_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'completed',
  'cancelled',
  'no_show',
];

export const EDITABLE_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'pending',
  'confirmed',
  'checked_in',
];

export function formatMoney(amount: unknown, currencyCode = 'INR'): string {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount ?? 0)) || 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currencyCode || 'INR'} ${num.toFixed(2)}`;
  }
}

export function formatDurationLabel(minutes: unknown): string {
  const mins = Number(minutes) || 0;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDisplayDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).slice(0, 10));
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTimeStamp(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toIsoDateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function extractAppointmentErrMsg(
  err: unknown,
  fallback = 'Operation failed',
): string {
  if (!err || typeof err !== 'object') return fallback;
  const e = err as {
    message?: string;
    response?: { data?: { error?: { message?: string }; message?: string } };
    data?: { error?: { message?: string }; message?: string };
  };
  return (
    e.response?.data?.error?.message ||
    e.response?.data?.message ||
    e.data?.error?.message ||
    e.data?.message ||
    e.message ||
    fallback
  );
}

export const POLICY_FIELD_RULES = {
  noShowRiskWindowDays: {
    label: 'Risk Window (Days)',
    min: 1,
    max: 365,
    decimal: false,
    required: true,
  },
  noShowRiskThreshold: {
    label: 'Risk Threshold (No-Shows)',
    min: 1,
    max: 20,
    decimal: false,
    required: true,
  },
  minBookingLeadMinutes: {
    label: 'Min Lead Time (Mins)',
    min: 0,
    max: 10080,
    decimal: false,
    required: true,
  },
  maxBookingAdvanceDays: {
    label: 'Max Advance Window (Days)',
    min: 1,
    max: 365,
    decimal: false,
    required: true,
  },
  noShowGracePeriodMinutes: {
    label: 'No-Show Grace Period (Mins)',
    min: 1,
    max: 1440,
    decimal: false,
    required: true,
  },
  rescheduleCutoffMinutes: {
    label: 'Reschedule Cutoff (Mins)',
    min: 0,
    max: 10080,
    decimal: false,
    required: true,
  },
  cancellationCutoffMinutes: {
    label: 'Cancellation Cutoff (Mins)',
    min: 0,
    max: 10080,
    decimal: false,
    required: true,
  },
  cancellationFeeAmount: {
    label: 'Cancellation Fee',
    min: 0,
    max: 999999,
    decimal: true,
    required: false,
  },
  noShowFeeAmount: {
    label: 'No-Show Fee',
    min: 0,
    max: 999999,
    decimal: true,
    required: false,
  },
} as const;

export type PolicyNumericField = keyof typeof POLICY_FIELD_RULES;

export function validateNumericPolicyField(
  field: PolicyNumericField,
  rawValue: string,
): string {
  const rule = POLICY_FIELD_RULES[field];
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return rule.required ? `${rule.label} is required` : '';
  }
  const pattern = rule.decimal ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/;
  if (!pattern.test(trimmed)) {
    return rule.decimal
      ? 'Only valid numbers are allowed (max 2 decimals)'
      : 'Only whole numbers are allowed';
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
    return `Must be between ${rule.min} and ${rule.max}`;
  }
  return '';
}
