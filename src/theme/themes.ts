import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type { AccentColorKey, ThemeMode } from '@/types';
import {
  ACCENT_PALETTES,
  BRAND_DEFAULT_ACCENT,
  GOLD_ACCENT,
  NEUTRAL_SURFACES,
  SEMANTIC_COLORS,
  type ColorShadeScale,
} from './colors';
import { radius, type SmsRadius } from './radius';
import { createShadows, type SmsShadows } from './shadows';
import { spacing, touchTargets, type SmsSpacing } from './spacing';
import { typography, type SmsTypography } from './typography';

export interface SmsThemeColors {
  primary: string;
  primaryHover: string;
  primaryDeep: string;
  primarySoft: string;
  primaryBorder: string;
  primaryScale: ColorShadeScale;
  onPrimary: string;
  gold: string;
  goldSoft: string;
  goldText: string;
  background: string;
  surface: string;
  card: string;
  cardElevated: string;
  cardHover: string;
  input: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  overlay: string;
  skeletonBase: string;
  skeletonHighlight: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
}

export interface SmsTheme {
  mode: 'light' | 'dark';
  isDark: boolean;
  accent: AccentColorKey;
  colors: SmsThemeColors;
  typography: SmsTypography;
  spacing: SmsSpacing;
  touchTargets: typeof touchTargets;
  radius: SmsRadius;
  shadows: SmsShadows;
}

export function createSmsTheme(
  resolvedMode: 'light' | 'dark' = 'light',
  accent: AccentColorKey = BRAND_DEFAULT_ACCENT,
): SmsTheme {
  const isDark = resolvedMode === 'dark';
  const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES[BRAND_DEFAULT_ACCENT];
  const neutrals = isDark ? NEUTRAL_SURFACES.dark : NEUTRAL_SURFACES.light;

  const primary = isDark ? palette.shades[500] : palette.shades[700];
  const primaryHover = isDark ? palette.shades[600] : palette.shades[800];
  const primaryDeep = palette.shades[800];

  return {
    mode: resolvedMode,
    isDark,
    accent,
    colors: {
      primary,
      primaryHover,
      primaryDeep,
      primarySoft: isDark ? 'rgba(168, 85, 247, 0.16)' : palette.shades[50],
      primaryBorder: isDark ? 'rgba(168, 85, 247, 0.36)' : palette.shades[200],
      primaryScale: palette.shades,
      onPrimary: '#FFFFFF',
      gold: isDark ? GOLD_ACCENT.amber : GOLD_ACCENT.main,
      goldSoft: isDark ? 'rgba(245, 158, 11, 0.16)' : GOLD_ACCENT.light,
      goldText: isDark ? GOLD_ACCENT.soft : GOLD_ACCENT.dark,
      ...neutrals,
      success: SEMANTIC_COLORS.success,
      successSoft: isDark ? SEMANTIC_COLORS.successSoftDark : SEMANTIC_COLORS.successSoftLight,
      danger: SEMANTIC_COLORS.danger,
      dangerSoft: isDark ? SEMANTIC_COLORS.dangerSoftDark : SEMANTIC_COLORS.dangerSoftLight,
      warning: SEMANTIC_COLORS.warning,
      warningSoft: isDark ? SEMANTIC_COLORS.warningSoftDark : SEMANTIC_COLORS.warningSoftLight,
      info: SEMANTIC_COLORS.info,
      infoSoft: isDark ? SEMANTIC_COLORS.infoSoftDark : SEMANTIC_COLORS.infoSoftLight,
    },
    typography,
    spacing,
    touchTargets,
    radius,
    shadows: createShadows(isDark, primary),
  };
}

export const lightTheme = createSmsTheme('light', BRAND_DEFAULT_ACCENT);
export const darkTheme = createSmsTheme('dark', BRAND_DEFAULT_ACCENT);

const SmsThemeContext = createContext<SmsTheme>(lightTheme);

export interface SmsThemeProviderProps {
  mode?: ThemeMode;
  accent?: AccentColorKey;
  children: React.ReactNode;
}

export function SmsThemeProvider({
  mode = 'system',
  accent = BRAND_DEFAULT_ACCENT,
  children,
}: SmsThemeProviderProps) {
  const systemScheme = useColorScheme();
  const resolvedMode: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const theme = useMemo(() => createSmsTheme(resolvedMode, accent), [resolvedMode, accent]);

  return React.createElement(SmsThemeContext.Provider, { value: theme }, children);
}

export function useSmsTheme(): SmsTheme {
  return useContext(SmsThemeContext);
}
