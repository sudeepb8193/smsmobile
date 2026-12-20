import type { SMSBadgeVariant } from '@/components/ui';
import type { LeaveStaffRef } from './types';

export function getStaffDisplayName(staff?: LeaveStaffRef | null, fallback = 'Staff'): string {
  if (!staff) return fallback;
  if (staff.fullName && staff.fullName.trim()) return staff.fullName.trim();
  const combined = `${staff.firstName ?? ''} ${staff.lastName ?? ''}`.trim();
  return combined || fallback;
}

export function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseYmd(ymd?: string | null): Date {
  if (!ymd) return new Date();
  const part = ymd.slice(0, 10);
  const [y, m, d] = part.split('-').map(Number);
  if (y === undefined || m === undefined || d === undefined || !y || !m || !d) {
    return new Date();
  }
  return new Date(y, m - 1, d);
}

export function formatShortDate(isoOrYmd?: string | null): string {
  if (!isoOrYmd) return '—';
  const parsed = new Date(isoOrYmd);
  if (Number.isNaN(parsed.getTime())) return isoOrYmd;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getLeaveStatusMeta(status?: string | null): {
  label: string;
  variant: SMSBadgeVariant;
} {
  const s = (status ?? '').toLowerCase().trim();
  switch (s) {
    case 'approved':
      return { label: 'Approved', variant: 'success' };
    case 'rejected':
      return { label: 'Rejected', variant: 'danger' };
    case 'cancelled':
      return { label: 'Cancelled', variant: 'neutral' };
    case 'pending':
      return { label: 'Pending Review', variant: 'warning' };
    default:
      return {
        label: s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Pending Review',
        variant: 'warning',
      };
  }
}

export function getTransactionTypeMeta(type?: string | null): {
  label: string;
  variant: SMSBadgeVariant;
} {
  switch (type) {
    case 'MANUAL_ADJUSTMENT':
      return { label: 'Manual Adjustment', variant: 'warning' };
    case 'MONTHLY_ACCRUAL':
      return { label: 'Monthly Accrual', variant: 'primary' };
    case 'LEAVE_APPROVED':
      return { label: 'Leave Approved', variant: 'danger' };
    case 'LEAVE_CANCELLED':
      return { label: 'Leave Cancelled', variant: 'success' };
    case 'CARRY_FORWARD':
      return { label: 'Carry Forward', variant: 'info' };
    case 'INITIAL_GRANT':
      return { label: 'Initial Grant', variant: 'primary' };
    default:
      return { label: type || 'Adjustment', variant: 'neutral' };
  }
}

export function extractArray<T>(
  raw: unknown,
  nestedKeys: string[] = ['data', 'items'],
): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const record = raw as Record<string, unknown>;
    for (const key of nestedKeys) {
      if (Array.isArray(record[key])) {
        return record[key] as T[];
      }
    }
  }
  return [];
}

export function extractTotalCount(raw: unknown, fallbackLength: number): number {
  if (raw && typeof raw === 'object') {
    const record = raw as {
      total?: number;
      count?: number;
      meta?: { total?: number };
    };
    if (typeof record.total === 'number') return record.total;
    if (typeof record.count === 'number') return record.count;
    if (typeof record.meta?.total === 'number') return record.meta.total;
  }
  return fallbackLength;
}

export const LEAVE_YEAR_OPTIONS = [2024, 2025, 2026, 2027].map((y) => ({
  value: String(y),
  label: String(y),
}));

export const LEAVE_MONTH_OPTIONS = [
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
