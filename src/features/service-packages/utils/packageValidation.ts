import type { SMSBadgeVariant } from '@/components/ui';
import type {
  PackageLookupService,
  PackageMetrics,
  PackageUsageLimitType,
  PurchaseStatus,
} from '../types';

export const MAX_PACKAGE_PRICE = 99999999.99;
export const MAX_VALIDITY_DAYS = 3650;
export const MAX_SESSION_QUANTITY = 1000;
export const MAX_REDEEM_QUANTITY = 100;

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

export function sanitizeIntegerInput(value: string): string {
  return String(value ?? '').replace(/[^0-9]/g, '');
}

export function sanitizeDecimalInput(value: string): string {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currency = 'INR',
): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `₹${num.toFixed(2)}`;
  }
}

export function validateDecimalAmount(
  raw: string | number | null | undefined,
  {
    required = true,
    min = 0.01,
    max = MAX_PACKAGE_PRICE,
    label = 'Amount',
  }: {
    required?: boolean;
    min?: number;
    max?: number;
    label?: string;
  } = {},
): string {
  const str = String(raw ?? '').trim();
  if (!str) return required ? `${label} is required` : '';
  if (!DECIMAL_2_REGEX.test(str)) {
    return `${label} must be a valid number with up to 2 decimal places`;
  }
  const num = Number(str);
  if (!Number.isFinite(num)) return `${label} must be a valid number`;
  if (num < min) {
    return min === 0
      ? `${label} cannot be negative`
      : `${label} must be at least ${min}`;
  }
  if (num > max) {
    return `${label} cannot exceed ${formatCurrency(max)}`;
  }
  return '';
}

export function validatePositiveInt(
  raw: string | number | null | undefined,
  {
    required = true,
    min = 1,
    max = MAX_VALIDITY_DAYS,
    label = 'Value',
  }: {
    required?: boolean;
    min?: number;
    max?: number;
    label?: string;
  } = {},
): string {
  const str = String(raw ?? '').trim();
  if (!str) return required ? `${label} is required` : '';
  if (!/^\d+$/.test(str)) {
    return `${label} must contain whole numbers only`;
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < min) {
    return `${label} must be at least ${min}`;
  }
  if (num > max) {
    return `${label} cannot exceed ${max}`;
  }
  return '';
}

export function formatDurationMinutes(mins?: number | null): string {
  const total = Number(mins ?? 0);
  if (total <= 0) return '0 mins';
  const hrs = Math.floor(total / 60);
  const rem = total % 60;
  if (hrs === 0) return `${rem} mins`;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${rem} min`;
}

export function generateClientIdempotencyKey(prefix = 'm12'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function computeDraftPackageMetrics({
  items = [],
  servicesMap = new Map<string, PackageLookupService>(),
  packagePriceAmount = 0,
  usageLimitType = 'fixed_count',
}: {
  items: { serviceId: string; quantityIncluded: string | number | null }[];
  servicesMap: Map<string, PackageLookupService>;
  packagePriceAmount: string | number;
  usageLimitType: PackageUsageLimitType;
}): PackageMetrics {
  let catalogPaise = 0;
  let totalDuration = 0;
  let totalSessions = 0;

  for (const item of items) {
    const svc = servicesMap.get(item.serviceId);
    if (!svc) continue;
    const pricePaise = Math.round(Number(svc.basePriceAmount ?? 0) * 100);
    const qty =
      usageLimitType === 'fixed_count'
        ? Math.max(1, Number(item.quantityIncluded || 1))
        : 1;
    catalogPaise += pricePaise * qty;
    totalDuration += Number(svc.baseDurationMinutes ?? 0) * qty;
    if (usageLimitType === 'fixed_count') {
      totalSessions += qty;
    }
  }

  const pkgPaise = Math.round(Number(packagePriceAmount || 0) * 100);
  const savingsPaise = catalogPaise - pkgPaise;
  const savingsPercentage =
    catalogPaise > 0
      ? Number(((savingsPaise * 100) / catalogPaise).toFixed(1))
      : 0;

  return {
    catalogValueAmount: Number((catalogPaise / 100).toFixed(2)),
    packagePriceAmount: Number((pkgPaise / 100).toFixed(2)),
    savingsAmount: Number((savingsPaise / 100).toFixed(2)),
    savingsPercentage,
    isCatalogLowerThanPackagePrice:
      catalogPaise > 0 && pkgPaise > catalogPaise,
    estimatedTotalDurationMinutes: totalDuration,
    totalSessionsIncluded:
      usageLimitType === 'fixed_count' ? totalSessions : null,
  };
}

export function getPurchaseStatusMeta(status?: PurchaseStatus | string): {
  label: string;
  variant: SMSBadgeVariant;
} {
  switch (status) {
    case 'active':
      return { label: 'Active', variant: 'success' };
    case 'fully_used':
      return { label: 'Fully Used', variant: 'neutral' };
    case 'expired':
      return { label: 'Expired', variant: 'warning' };
    case 'cancelled':
      return { label: 'Cancelled', variant: 'danger' };
    default:
      return { label: status || 'Unknown', variant: 'neutral' };
  }
}

export function toIsoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(raw?: string | null): Date | null {
  if (!raw) return null;
  const datePart = raw.split('T')[0];
  if (!datePart) return null;
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}
