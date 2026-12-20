import { Platform } from 'react-native';
import type { ThemeFontFamilyKey } from '@/types';

export const FONT_FAMILY_OPTIONS: readonly {
  key: ThemeFontFamilyKey;
  label: string;
  previewNote: string;
  sans: string;
  sansMedium: string;
}[] = [
  {
    key: 'Inter',
    label: 'Inter',
    previewNote: 'Clean geometric UI',
    sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' })!,
    sansMedium: Platform.select({
      ios: 'System',
      android: 'sans-serif-medium',
      default: 'System',
    })!,
  },
  {
    key: 'Roboto',
    label: 'Roboto',
    previewNote: 'Modern Android native',
    sans: Platform.select({ ios: 'Helvetica Neue', android: 'Roboto', default: 'Roboto' })!,
    sansMedium: Platform.select({
      ios: 'HelveticaNeue-Medium',
      android: 'sans-serif-medium',
      default: 'Roboto',
    })!,
  },
  {
    key: 'Outfit',
    label: 'Outfit',
    previewNote: 'Rounded salon display',
    sans: Platform.select({
      ios: 'Avenir Next',
      android: 'sans-serif-light',
      default: 'System',
    })!,
    sansMedium: Platform.select({
      ios: 'AvenirNext-Medium',
      android: 'sans-serif-medium',
      default: 'System',
    })!,
  },
  {
    key: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    previewNote: 'Editorial clarity',
    sans: Platform.select({ ios: 'Avenir', android: 'sans-serif-condensed', default: 'System' })!,
    sansMedium: Platform.select({
      ios: 'Avenir-Medium',
      android: 'sans-serif-medium',
      default: 'System',
    })!,
  },
  {
    key: 'SF Pro',
    label: 'SF Pro',
    previewNote: 'Crisp Apple system',
    sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' })!,
    sansMedium: Platform.select({
      ios: 'System',
      android: 'sans-serif-medium',
      default: 'System',
    })!,
  },
];

export const fontFamilies = {
  sans: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
  sansMedium: Platform.select({ ios: 'System', android: 'sans-serif-medium', default: 'System' }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
} as const;

export const fontSizes = {
  xs: 11,
  sm: 12,
  md: 14,
  base: 15,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
} as const;

export const lineHeights = {
  xs: 16,
  sm: 18,
  md: 20,
  base: 22,
  lg: 24,
  xl: 28,
  '2xl': 32,
  '3xl': 38,
} as const;

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
} as const;

export const typography = {
  fontFamilyKey: 'Inter' as ThemeFontFamilyKey,
  fontFamilies,
  fontSizes,
  lineHeights,
  fontWeights,
};

export interface SmsTypography {
  fontFamilyKey: ThemeFontFamilyKey;
  fontFamilies: {
    sans: string;
    sansMedium: string;
    mono: string;
  };
  fontSizes: typeof fontSizes;
  lineHeights: typeof lineHeights;
  fontWeights: typeof fontWeights;
}

export function createTypography(fontFamilyKey: ThemeFontFamilyKey = 'Inter'): SmsTypography {
  const matched =
    FONT_FAMILY_OPTIONS.find((item) => item.key === fontFamilyKey) ?? FONT_FAMILY_OPTIONS[0]!;
  return {
    fontFamilyKey: matched.key,
    fontFamilies: {
      sans: matched.sans,
      sansMedium: matched.sansMedium,
      mono: fontFamilies.mono,
    },
    fontSizes,
    lineHeights,
    fontWeights,
  };
}
