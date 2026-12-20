import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import type {
  ThemeAccentSelection,
  ThemeBorderRadiusOption,
  ThemeDensity,
  ThemeFontFamilyKey,
  ThemeMode,
} from '@/types';
import {
  ACCENT_PALETTES,
  BRAND_DEFAULT_ACCENT,
  GOLD_ACCENT,
  NEUTRAL_SURFACES,
  SEMANTIC_COLORS,
  generatePaletteFromHex,
  hexToRgba,
  normalizeHexColor,
  type ColorShadeScale,
} from './colors';
import { createRadiusScale, type SmsRadius } from './radius';
import { createShadows, type SmsShadows } from './shadows';
import { createSpacingScale, touchTargets, type SmsSpacing } from './spacing';
import { createTypography, type SmsTypography } from './typography';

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
  accent: ThemeAccentSelection;
  customColor: string;
  fontFamily: ThemeFontFamilyKey;
  borderRadius: ThemeBorderRadiusOption;
  density: ThemeDensity;
  smoothAnimations: boolean;
  boldFocusRings: boolean;
  colors: SmsThemeColors;
  typography: SmsTypography;
  spacing: SmsSpacing;
  touchTargets: typeof touchTargets;
  radius: SmsRadius;
  shadows: SmsShadows;
}

export interface CreateSmsThemeOptions {
  customColor?: string;
  fontFamily?: ThemeFontFamilyKey;
  borderRadius?: ThemeBorderRadiusOption;
  density?: ThemeDensity;
  smoothAnimations?: boolean;
  boldFocusRings?: boolean;
}

export function createSmsTheme(
  resolvedMode: 'light' | 'dark' = 'light',
  accent: ThemeAccentSelection = BRAND_DEFAULT_ACCENT,
  options: CreateSmsThemeOptions = {},
): SmsTheme {
  const isDark = resolvedMode === 'dark';
  const normalizedCustomColor = normalizeHexColor(options.customColor, '#A855F7');
  const palette =
    accent === 'custom'
      ? {
          name: 'Custom',
          hex: normalizedCustomColor,
          shades: generatePaletteFromHex(normalizedCustomColor),
        }
      : (ACCENT_PALETTES[accent] ?? ACCENT_PALETTES[BRAND_DEFAULT_ACCENT]);

  const neutrals = isDark ? NEUTRAL_SURFACES.dark : NEUTRAL_SURFACES.light;

  const primary = isDark ? palette.shades[500] : palette.shades[700];
  const primaryHover = isDark ? palette.shades[600] : palette.shades[800];
  const primaryDeep = palette.shades[800];

  const fontFamily: ThemeFontFamilyKey = options.fontFamily ?? 'Inter';
  const borderRadius: ThemeBorderRadiusOption = options.borderRadius ?? 12;
  const density: ThemeDensity = options.density ?? 'standard';
  const smoothAnimations = options.smoothAnimations ?? true;
  const boldFocusRings = options.boldFocusRings ?? false;

  return {
    mode: resolvedMode,
    isDark,
    accent,
    customColor: normalizedCustomColor,
    fontFamily,
    borderRadius,
    density,
    smoothAnimations,
    boldFocusRings,
    colors: {
      primary,
      primaryHover,
      primaryDeep,
      primarySoft: isDark ? hexToRgba(palette.shades[500], 0.16) : palette.shades[50],
      primaryBorder: isDark ? hexToRgba(palette.shades[500], 0.36) : palette.shades[200],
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
    typography: createTypography(fontFamily),
    spacing: createSpacingScale(density),
    touchTargets,
    radius: createRadiusScale(borderRadius),
    shadows: createShadows(isDark, primary),
  };
}

export const lightTheme = createSmsTheme('light', BRAND_DEFAULT_ACCENT);
export const darkTheme = createSmsTheme('dark', BRAND_DEFAULT_ACCENT);

const SmsThemeContext = createContext<SmsTheme>(lightTheme);

export interface SmsThemeProviderProps {
  mode?: ThemeMode;
  accent?: ThemeAccentSelection;
  customColor?: string;
  fontFamily?: ThemeFontFamilyKey;
  borderRadius?: ThemeBorderRadiusOption;
  density?: ThemeDensity;
  smoothAnimations?: boolean;
  boldFocusRings?: boolean;
  children: React.ReactNode;
}

export function SmsThemeProvider({
  mode = 'system',
  accent = BRAND_DEFAULT_ACCENT,
  customColor = '#A855F7',
  fontFamily = 'Inter',
  borderRadius = 12,
  density = 'standard',
  smoothAnimations = true,
  boldFocusRings = false,
  children,
}: SmsThemeProviderProps) {
  const systemScheme = useColorScheme();
  const resolvedMode: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const theme = useMemo(
    () =>
      createSmsTheme(resolvedMode, accent, {
        customColor,
        fontFamily,
        borderRadius,
        density,
        smoothAnimations,
        boldFocusRings,
      }),
    [resolvedMode, accent, customColor, fontFamily, borderRadius, density, smoothAnimations, boldFocusRings],
  );

  return React.createElement(SmsThemeContext.Provider, { value: theme }, children);
}

export function useSmsTheme(): SmsTheme {
  return useContext(SmsThemeContext);
}
