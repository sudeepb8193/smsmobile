import type { SMSBadgeVariant } from '@/components/ui';
import type {
  CustomerStatus,
  RegistrationSource,
  SegmentRuleCriteria,
} from '../types';

export const STATUS_BADGE_VARIANT: Record<CustomerStatus, SMSBadgeVariant> = {
  active: 'success',
  inactive: 'neutral',
  blocked: 'danger',
  do_not_contact: 'warning',
};

export const STATUS_LABEL: Record<CustomerStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  blocked: 'Blocked',
  do_not_contact: 'Do Not Contact',
};

export const SOURCE_LABELS: Record<string, string> = {
  walk_in: 'Walk-In',
  front_desk: 'Front Desk',
  online_portal: 'Online Portal',
  mobile_app: 'Mobile App',
  import: 'Import',
  referral: 'Referral',
  lead_conversion: 'Lead Conversion',
};

export const TAG_PALETTE = [
  '#8B5CF6',
  '#EC4899',
  '#10B981',
  '#F59E0B',
  '#3B82F6',
  '#14B8A6',
] as const;

export const SEGMENT_FIELD_DEFINITIONS = [
  {
    value: 'totalSpendAmount',
    label: 'Net Lifetime Spend',
    kind: 'number' as const,
    operators: [
      { value: 'gte', label: 'is at least (>=)' },
      { value: 'lte', label: 'is at most (<=)' },
      { value: 'gt', label: 'is greater than (>)' },
      { value: 'lt', label: 'is less than (<)' },
      { value: 'eq', label: 'equals (=)' },
    ],
  },
  {
    value: 'totalVisits',
    label: 'Total Visits',
    kind: 'int' as const,
    operators: [
      { value: 'gte', label: 'is at least (>=)' },
      { value: 'lte', label: 'is at most (<=)' },
      { value: 'eq', label: 'equals (=)' },
    ],
  },
  {
    value: 'daysSinceLastVisit',
    label: 'Days Since Last Visit',
    kind: 'int' as const,
    operators: [
      { value: 'gt', label: 'more than (>)' },
      { value: 'gte', label: 'at least (>=)' },
      { value: 'lt', label: 'within last (<)' },
      { value: 'lte', label: 'at most (<=)' },
    ],
  },
  {
    value: 'customerAgeDays',
    label: 'Customer Age (Days)',
    kind: 'int' as const,
    operators: [
      { value: 'lte', label: 'within last (<=)' },
      { value: 'gte', label: 'at least (>=)' },
    ],
  },
  {
    value: 'marketingOptIn',
    label: 'Marketing Consent',
    kind: 'boolean' as const,
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'status',
    label: 'Customer Status',
    kind: 'status' as const,
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'registeredBranchId',
    label: 'Home Branch',
    kind: 'branch' as const,
    operators: [{ value: 'eq', label: 'is' }],
  },
  {
    value: 'tag',
    label: 'Customer Tag',
    kind: 'string' as const,
    operators: [{ value: 'eq', label: 'matches' }],
  },
  {
    value: 'hasPackagePurchase',
    label: 'Has Package Purchase',
    kind: 'boolean' as const,
    operators: [{ value: 'eq', label: 'is' }],
  },
] as const;

export function getStatusBadgeMeta(status?: string | null): {
  label: string;
  variant: SMSBadgeVariant;
} {
  const key = (status ?? 'active') as CustomerStatus;
  return {
    label: STATUS_LABEL[key] ?? status ?? 'Active',
    variant: STATUS_BADGE_VARIANT[key] ?? 'neutral',
  };
}

export function getSourceLabel(source?: RegistrationSource | string | null): string {
  if (!source) return 'Front Desk';
  return SOURCE_LABELS[source] ?? String(source).replace(/_/g, ' ');
}

export function formatMoney(
  amount: number | string | null | undefined,
  currencyCode = 'INR',
  decimals = 2,
): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return `${currencyCode || 'INR'} 0.00`;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currencyCode || 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(num);
  } catch {
    return `${currencyCode || 'INR'} ${num.toFixed(decimals)}`;
  }
}

export function summarizeSegmentAst(
  ruleCriteria?: SegmentRuleCriteria | null,
): string {
  if (!ruleCriteria || !Array.isArray(ruleCriteria.conditions)) {
    return 'Manual selection';
  }
  const joiner = ruleCriteria.logic === 'OR' ? ' OR ' : ' AND ';
  return ruleCriteria.conditions
    .map((c) => {
      const fieldMeta = SEGMENT_FIELD_DEFINITIONS.find((f) => f.value === c.field);
      const label = fieldMeta?.label || c.field;
      const valDisplay = Array.isArray(c.value)
        ? c.value.join(', ')
        : String(c.value);
      return `${label} ${c.operator} ${valDisplay}`;
    })
    .join(joiner);
}

export function isValidEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

export function isValidPhone(val: string): boolean {
  return /^[+\d\s\-()]{6,20}$/.test(val);
}

export function getInitials(name?: string | null): string {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CU';
  if (parts.length === 1) return (parts[0] ?? 'CU').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? 'C';
  const last = parts[parts.length - 1]?.[0] ?? 'U';
  return `${first}${last}`.toUpperCase();
}
