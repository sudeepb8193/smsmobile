import type { ThemeBorderRadiusOption } from '@/types';

export const BORDER_RADIUS_OPTIONS: readonly { val: ThemeBorderRadiusOption; label: string }[] = [
  { val: 4, label: 'Sharp (4px)' },
  { val: 8, label: 'Subtle (8px)' },
  { val: 12, label: 'Rounded (12px)' },
  { val: 16, label: 'Pill (16px)' },
];

export const radius = {
  none: 0,
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  pill: 9999,
} as const;

export interface SmsRadius {
  none: number;
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  '2xl': number;
  pill: number;
}

export function createRadiusScale(baseRadius: ThemeBorderRadiusOption = 12): SmsRadius {
  if (baseRadius === 12) {
    return { ...radius };
  }
  return {
    none: 0,
    xs: Math.max(2, Math.round(baseRadius * 0.5)),
    sm: Math.max(4, baseRadius - 4),
    md: baseRadius,
    lg: baseRadius + 4,
    xl: baseRadius + 8,
    '2xl': baseRadius + 12,
    pill: 9999,
  };
}
