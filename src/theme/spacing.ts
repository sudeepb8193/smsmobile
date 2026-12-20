import type { ThemeDensity } from '@/types';

export const DENSITY_OPTIONS: readonly {
  key: ThemeDensity;
  label: string;
  desc: string;
}[] = [
  { key: 'relaxed', label: 'Relaxed', desc: 'Spacious padding' },
  { key: 'standard', label: 'Standard', desc: 'Balanced layout' },
  { key: 'tight', label: 'Tight', desc: 'Compact data density' },
];

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
} as const;

export const touchTargets = {
  minHeight: 44,
  buttonHeightSm: 38,
  buttonHeightMd: 46,
  buttonHeightLg: 52,
  iconButtonSm: 36,
  iconButtonMd: 44,
  iconButtonLg: 50,
} as const;

export interface SmsSpacing {
  none: number;
  xxs: number;
  xs: number;
  sm: number;
  md: number;
  base: number;
  lg: number;
  xl: number;
  '2xl': number;
  '3xl': number;
  '4xl': number;
}

export function createSpacingScale(density: ThemeDensity = 'standard'): SmsSpacing {
  if (density === 'standard') {
    return { ...spacing };
  }
  const factor = density === 'relaxed' ? 1.25 : 0.8;
  return {
    none: 0,
    xxs: spacing.xxs,
    xs: Math.max(2, Math.round(spacing.xs * factor)),
    sm: Math.max(4, Math.round(spacing.sm * factor)),
    md: Math.max(6, Math.round(spacing.md * factor)),
    base: Math.max(10, Math.round(spacing.base * factor)),
    lg: Math.max(14, Math.round(spacing.lg * factor)),
    xl: Math.max(16, Math.round(spacing.xl * factor)),
    '2xl': Math.max(22, Math.round(spacing['2xl'] * factor)),
    '3xl': Math.max(28, Math.round(spacing['3xl'] * factor)),
    '4xl': Math.max(36, Math.round(spacing['4xl'] * factor)),
  };
}
