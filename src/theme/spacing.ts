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

export type SmsSpacing = typeof spacing;
