import type { AddonCommissionType } from '../types';

export const MAX_ADDON_PRICE = 99999999.99;
export const MAX_ADDON_DURATION_MINUTES = 1440;

const DECIMAL_2_REGEX = /^\d+(\.\d{1,2})?$/;

export const sanitizeIntegerInput = (value: string): string =>
  String(value ?? '').replace(/[^0-9]/g, '');

export const sanitizeDecimalInput = (value: string): string => {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
};

export const slugifyAddonName = (text: string): string =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

export const formatCurrency = (
  amount: number | string | null | undefined,
  currency = 'INR',
): string => {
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
};

export const formatDurationMinutes = (mins?: number | null): string => {
  const total = Number(mins ?? 0);
  if (!total || total <= 0) return '—';
  const hrs = Math.floor(total / 60);
  const rem = total % 60;
  if (hrs === 0) return `${rem} min`;
  if (rem === 0) return `${hrs} hr${hrs > 1 ? 's' : ''}`;
  return `${hrs} hr ${rem} min`;
};

export const validateAddonPrice = (raw: string | number | null | undefined): string => {
  const str = String(raw ?? '').trim();
  if (!str) return 'Price is required';
  if (!DECIMAL_2_REGEX.test(str)) {
    return 'Price must be a valid number with up to 2 decimal places';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) return 'Price cannot be negative';
  if (num > MAX_ADDON_PRICE) {
    return `Price cannot exceed ${formatCurrency(MAX_ADDON_PRICE)}`;
  }
  return '';
};

export const validateAddonDuration = (
  raw: string | number | null | undefined,
  required = true,
): string => {
  const str = String(raw ?? '').trim();
  if (!str) return required ? 'Duration is required for Service Add-ons' : '';
  if (!/^\d+$/.test(str)) {
    return 'Duration must be a whole number of minutes';
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Duration must be greater than zero';
  }
  if (num > MAX_ADDON_DURATION_MINUTES) {
    return `Duration cannot exceed ${MAX_ADDON_DURATION_MINUTES} minutes`;
  }
  return '';
};

export const validateAddonCommission = ({
  isCommissionEligible,
  commissionType,
  commissionValue,
  effectiveFrom,
  effectiveTo,
}: {
  isCommissionEligible: boolean;
  commissionType: AddonCommissionType;
  commissionValue: string | number | null | undefined;
  effectiveFrom: string;
  effectiveTo?: string | null;
}): string => {
  if (!effectiveFrom) {
    return 'Effective From date is required';
  }
  if (effectiveTo && effectiveTo < effectiveFrom) {
    return 'Effective To date cannot precede Effective From date';
  }
  if (!isCommissionEligible) {
    return '';
  }
  const str = String(commissionValue ?? '').trim();
  if (!str) return 'Commission value is required';
  if (!DECIMAL_2_REGEX.test(str)) {
    return 'Commission value must have at most 2 decimal places';
  }
  const val = Number(str);
  if (!Number.isFinite(val) || val < 0) {
    return 'Commission value cannot be negative';
  }
  if (commissionType === 'percentage' && val > 100) {
    return 'Percentage commission cannot exceed 100%';
  }
  if (commissionType === 'fixed' && val > MAX_ADDON_PRICE) {
    return `Fixed commission cannot exceed ${formatCurrency(MAX_ADDON_PRICE)}`;
  }
  return '';
};

export const toIsoDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseIsoDate = (raw?: string | null): Date | null => {
  if (!raw) return null;
  const parts = String(raw).split('T')[0]?.split('-');
  if (!parts || parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};
