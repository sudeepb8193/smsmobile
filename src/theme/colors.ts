import type { AccentColorKey } from '@/types';

export type ColorShadeScale = {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
  950: string;
};

export interface AccentPaletteDefinition {
  name: string;
  hex: string;
  shades: ColorShadeScale;
}

/**
 * Exact accent palettes imported from the existing SMS web frontend (themeTokens.js).
 * Mobile defaults to `purple` (deep purple primary brand identity).
 */
export const ACCENT_PALETTES: Record<AccentColorKey, AccentPaletteDefinition> = {
  purple: {
    name: 'Purple',
    hex: '#A855F7',
    shades: {
      50: '#FAF5FF',
      100: '#F3E8FF',
      200: '#E9D5FF',
      300: '#D8B4FE',
      400: '#C084FC',
      500: '#A855F7',
      600: '#9333EA',
      700: '#7E22CE',
      800: '#6B21A8',
      900: '#581C87',
      950: '#3B0764',
    },
  },
  violet: {
    name: 'Violet',
    hex: '#8B5CF6',
    shades: {
      50: '#F5F3FF',
      100: '#EDE9FE',
      200: '#DDD6FE',
      300: '#C4B5FD',
      400: '#A78BFA',
      500: '#8B5CF6',
      600: '#7C3AED',
      700: '#6D28D9',
      800: '#5B21B6',
      900: '#4C1D95',
      950: '#2E1065',
    },
  },
  burgundy: {
    name: 'Burgundy',
    hex: '#8A4A52',
    shades: {
      50: '#FAF0F2',
      100: '#F5E1E5',
      200: '#E9C4CB',
      300: '#D79AA4',
      400: '#BF6E7C',
      500: '#8A4A52',
      600: '#753C44',
      700: '#602F36',
      800: '#4E262C',
      900: '#3D1F24',
      950: '#21141A',
    },
  },
  blue: {
    name: 'Blue',
    hex: '#2563EB',
    shades: {
      50: '#EFF6FF',
      100: '#DBEAFE',
      200: '#BFDBFE',
      300: '#93C5FD',
      400: '#60A5FA',
      500: '#2563EB',
      600: '#1D4ED8',
      700: '#1E40AF',
      800: '#1E3A8A',
      900: '#172554',
      950: '#0B132B',
    },
  },
  emerald: {
    name: 'Emerald',
    hex: '#10B981',
    shades: {
      50: '#ECFDF5',
      100: '#D1FAE5',
      200: '#A7F3D0',
      300: '#6EE7B7',
      400: '#34D399',
      500: '#10B981',
      600: '#059669',
      700: '#047857',
      800: '#065F46',
      900: '#064E3B',
      950: '#022C22',
    },
  },
  amber: {
    name: 'Amber',
    hex: '#F59E0B',
    shades: {
      50: '#FFFBEB',
      100: '#FEF3C7',
      200: '#FDE68A',
      300: '#FCD34D',
      400: '#FBBF24',
      500: '#F59E0B',
      600: '#D97706',
      700: '#B45309',
      800: '#92400E',
      900: '#78350F',
      950: '#451A03',
    },
  },
  orange: {
    name: 'Orange',
    hex: '#F97316',
    shades: {
      50: '#FFF7ED',
      100: '#FFEDD5',
      200: '#FED7AA',
      300: '#FDBA74',
      400: '#FB923C',
      500: '#F97316',
      600: '#EA580C',
      700: '#C2410C',
      800: '#9A3412',
      900: '#7C2D12',
      950: '#431407',
    },
  },
  rose: {
    name: 'Rose',
    hex: '#F43F5E',
    shades: {
      50: '#FFF1F2',
      100: '#FFE4E6',
      200: '#FECDD3',
      300: '#FDA4AF',
      400: '#FB7185',
      500: '#F43F5E',
      600: '#E11D48',
      700: '#BE123C',
      800: '#9F1239',
      900: '#881337',
      950: '#4C0519',
    },
  },
  cyan: {
    name: 'Cyan',
    hex: '#06B6D4',
    shades: {
      50: '#ECFEFF',
      100: '#CFFAFE',
      200: '#A5F3FC',
      300: '#67E8F9',
      400: '#22D3EE',
      500: '#06B6D4',
      600: '#0891B2',
      700: '#0E7490',
      800: '#155E75',
      900: '#164E63',
      950: '#083344',
    },
  },
  coral: {
    name: 'Coral',
    hex: '#FF6B6B',
    shades: {
      50: '#FFF0F0',
      100: '#FFE0E0',
      200: '#FFC2C2',
      300: '#FFA1A1',
      400: '#FF8080',
      500: '#FF6B6B',
      600: '#E64A4A',
      700: '#C43131',
      800: '#A02222',
      900: '#801616',
      950: '#4D0808',
    },
  },
};

export const BRAND_DEFAULT_ACCENT: AccentColorKey = 'purple';

export const GOLD_ACCENT = {
  light: '#FEF3C7',
  soft: '#FDE68A',
  main: '#D4AF37',
  amber: '#F59E0B',
  dark: '#B45309',
} as const;

export const SEMANTIC_COLORS = {
  success: '#10B981',
  successDark: '#059669',
  successSoftLight: 'rgba(16, 185, 129, 0.12)',
  successSoftDark: 'rgba(16, 185, 129, 0.18)',
  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerSoftLight: 'rgba(239, 68, 68, 0.12)',
  dangerSoftDark: 'rgba(239, 68, 68, 0.18)',
  warning: '#F59E0B',
  warningDark: '#D97706',
  warningSoftLight: 'rgba(245, 158, 11, 0.12)',
  warningSoftDark: 'rgba(245, 158, 11, 0.18)',
  info: '#3B82F6',
  infoSoftLight: 'rgba(59, 130, 246, 0.12)',
  infoSoftDark: 'rgba(59, 130, 246, 0.18)',
} as const;

export const NEUTRAL_SURFACES = {
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    card: '#FFFFFF',
    cardElevated: '#FFFFFF',
    cardHover: '#F1F5F9',
    input: '#F8FAFC',
    border: '#E2E8F0',
    borderSubtle: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textInverse: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.45)',
    skeletonBase: '#E2E8F0',
    skeletonHighlight: '#F1F5F9',
  },
  dark: {
    background: '#08080A',
    surface: '#0E0E12',
    card: '#141417',
    cardElevated: '#18181D',
    cardHover: '#18181D',
    input: '#101013',
    border: '#26262C',
    borderSubtle: '#1F1F24',
    textPrimary: '#FFFFFF',
    textSecondary: '#9E9EA7',
    textMuted: '#666670',
    textInverse: '#08080A',
    overlay: 'rgba(0, 0, 0, 0.72)',
    skeletonBase: '#18181D',
    skeletonHighlight: '#26262C',
  },
} as const;

/**
 * Exact slate / zinc / neutral scale from web tailwind.config.js (NeoVision dark & crisp light neutrals).
 */
export const SLATE_NEUTRAL_SCALE = {
  50: '#F9F9FB',
  100: '#F2F2F5',
  200: '#E4E4E9',
  300: '#CBCBD4',
  400: '#9E9EA7',
  500: '#666670',
  600: '#484852',
  700: '#26262C',
  750: '#1F1F24',
  800: '#18181D',
  850: '#141417',
  900: '#0E0E12',
  950: '#08080A',
} as const;

export function normalizeHexColor(hex?: string | null, fallback = '#A855F7'): string {
  if (!hex || typeof hex !== 'string') return fallback;
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean[0]! + clean[0]! + clean[1]! + clean[1]! + clean[2]! + clean[2]!;
  }
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
  return `#${clean.toUpperCase()}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = normalizeHexColor(hex).replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function hexToHsl(hex?: string | null): { h: number; s: number; l: number } {
  const normalized = normalizeHexColor(hex, '#A855F7');
  const c = normalized.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h, s, l };
}

export function hslToHex(hue: number, sat: number, lig: number): string {
  const h = ((hue % 1) + 1) % 1;
  const s = Math.min(1, Math.max(0, sat));
  const l = Math.min(1, Math.max(0, lig));

  let rr: number;
  let gg: number;
  let bb: number;
  if (s === 0) {
    rr = gg = bb = l;
  } else {
    const hue2rgb = (p: number, q: number, tIn: number): number => {
      let t = tIn;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    rr = hue2rgb(p, q, h + 1 / 3);
    gg = hue2rgb(p, q, h);
    bb = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (x: number) => {
    const hx = Math.round(Math.min(255, Math.max(0, x * 255))).toString(16);
    return hx.length === 1 ? `0${hx}` : hx;
  };
  return `#${toHex(rr)}${toHex(gg)}${toHex(bb)}`.toUpperCase();
}

/**
 * Exact HSL 50-950 palette generator imported from web themeTokens.js for custom hex accents.
 */
export function generatePaletteFromHex(hex?: string | null): ColorShadeScale {
  const normalized = normalizeHexColor(hex, '#A855F7');
  const { h, s, l } = hexToHsl(normalized);

  return {
    50: hslToHex(h, Math.min(1, s * 0.9), 0.96),
    100: hslToHex(h, Math.min(1, s * 0.9), 0.91),
    200: hslToHex(h, Math.min(1, s * 0.92), 0.82),
    300: hslToHex(h, Math.min(1, s * 0.95), 0.71),
    400: hslToHex(h, s, 0.59),
    500: normalized,
    600: hslToHex(h, s, Math.max(0.05, l * 0.85)),
    700: hslToHex(h, s, Math.max(0.05, l * 0.7)),
    800: hslToHex(h, s, Math.max(0.04, l * 0.55)),
    900: hslToHex(h, s, Math.max(0.03, l * 0.4)),
    950: hslToHex(h, s, Math.max(0.02, l * 0.22)),
  };
}
