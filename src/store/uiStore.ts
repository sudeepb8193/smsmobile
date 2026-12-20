import { create } from 'zustand';
import type {
  ThemeAccentSelection,
  ThemeBorderRadiusOption,
  ThemeDensity,
  ThemeFontFamilyKey,
  ThemeMode,
} from '@/types';
import { STORAGE_KEYS } from '@/config';
import type { SupportedLocale } from '@/i18n';
import { kvStorage } from '@/lib/storage/kv';
import { ACCENT_PALETTES, BRAND_DEFAULT_ACCENT, normalizeHexColor } from '@/theme';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
}

export interface UiState {
  themeMode: ThemeMode;
  accentColor: ThemeAccentSelection;
  customColor: string;
  fontFamily: ThemeFontFamilyKey;
  borderRadius: ThemeBorderRadiusOption;
  density: ThemeDensity;
  smoothAnimations: boolean;
  boldFocusRings: boolean;
  isThemeModalOpen: boolean;
  locale: SupportedLocale;
  currentToast: ToastMessage | null;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setAccentColor: (accent: ThemeAccentSelection) => void;
  setCustomColor: (hex: string) => void;
  setFontFamily: (font: ThemeFontFamilyKey) => void;
  setBorderRadius: (radius: ThemeBorderRadiusOption) => void;
  setDensity: (density: ThemeDensity) => void;
  setSmoothAnimations: (enabled: boolean) => void;
  setBoldFocusRings: (enabled: boolean) => void;
  openThemeModal: () => void;
  closeThemeModal: () => void;
  resetThemeDefaults: () => void;
  setLocale: (locale: SupportedLocale) => void;
  showToast: (options: {
    message: string;
    title?: string;
    variant?: ToastVariant;
    durationMs?: number;
  }) => void;
  dismissToast: () => void;
}

const VALID_ACCENTS = new Set<string>([...Object.keys(ACCENT_PALETTES), 'custom']);
const VALID_FONTS = new Set<ThemeFontFamilyKey>([
  'Inter',
  'Roboto',
  'Outfit',
  'Plus Jakarta Sans',
  'SF Pro',
]);
const VALID_RADII = new Set<number>([4, 8, 12, 16]);
const VALID_DENSITIES = new Set<ThemeDensity>(['relaxed', 'standard', 'tight']);

function readInitialThemeMode(): ThemeMode {
  const saved = kvStorage.getString(STORAGE_KEYS.THEME_MODE);
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light';
}

function readInitialAccent(): ThemeAccentSelection {
  const saved = kvStorage.getString(STORAGE_KEYS.ACCENT_COLOR);
  return saved && VALID_ACCENTS.has(saved)
    ? (saved as ThemeAccentSelection)
    : BRAND_DEFAULT_ACCENT;
}

function readInitialCustomColor(): string {
  const saved = kvStorage.getString(STORAGE_KEYS.CUSTOM_COLOR);
  return normalizeHexColor(saved, ACCENT_PALETTES[BRAND_DEFAULT_ACCENT].hex);
}

function readInitialFontFamily(): ThemeFontFamilyKey {
  const saved = kvStorage.getString(STORAGE_KEYS.FONT_FAMILY) as ThemeFontFamilyKey | null;
  return saved && VALID_FONTS.has(saved) ? saved : 'Inter';
}

function readInitialBorderRadius(): ThemeBorderRadiusOption {
  const raw = Number(kvStorage.getString(STORAGE_KEYS.BORDER_RADIUS));
  return VALID_RADII.has(raw) ? (raw as ThemeBorderRadiusOption) : 12;
}

function readInitialDensity(): ThemeDensity {
  const saved = kvStorage.getString(STORAGE_KEYS.LAYOUT_DENSITY) as ThemeDensity | null;
  return saved && VALID_DENSITIES.has(saved) ? saved : 'standard';
}

function readInitialBoolean(key: string, defaultValue: boolean): boolean {
  const saved = kvStorage.getString(key);
  if (saved === 'true') return true;
  if (saved === 'false') return false;
  return defaultValue;
}

export const useUiStore = create<UiState>((set, get) => ({
  themeMode: readInitialThemeMode(),
  accentColor: readInitialAccent(),
  customColor: readInitialCustomColor(),
  fontFamily: readInitialFontFamily(),
  borderRadius: readInitialBorderRadius(),
  density: readInitialDensity(),
  smoothAnimations: readInitialBoolean(STORAGE_KEYS.SMOOTH_ANIMATIONS, true),
  boldFocusRings: readInitialBoolean(STORAGE_KEYS.BOLD_FOCUS_RINGS, false),
  isThemeModalOpen: false,
  locale: (kvStorage.getString(STORAGE_KEYS.LOCALE) as SupportedLocale) || 'en',
  currentToast: null,

  setThemeMode: (themeMode) => {
    kvStorage.setString(STORAGE_KEYS.THEME_MODE, themeMode);
    set({ themeMode });
  },

  toggleThemeMode: () => {
    const next: ThemeMode = get().themeMode === 'dark' ? 'light' : 'dark';
    kvStorage.setString(STORAGE_KEYS.THEME_MODE, next);
    set({ themeMode: next });
  },

  setAccentColor: (accentColor) => {
    kvStorage.setString(STORAGE_KEYS.ACCENT_COLOR, accentColor);
    set({ accentColor });
  },

  setCustomColor: (hex) => {
    const trimmed = hex.trim();
    const isCompleteHex = /^#[0-9A-Fa-f]{6}$/.test(trimmed);
    if (isCompleteHex) {
      const normalized = normalizeHexColor(trimmed);
      kvStorage.setString(STORAGE_KEYS.CUSTOM_COLOR, normalized);
      set({ customColor: normalized });
    } else {
      set({ customColor: trimmed });
    }
  },

  setFontFamily: (fontFamily) => {
    kvStorage.setString(STORAGE_KEYS.FONT_FAMILY, fontFamily);
    set({ fontFamily });
  },

  setBorderRadius: (borderRadius) => {
    kvStorage.setString(STORAGE_KEYS.BORDER_RADIUS, String(borderRadius));
    set({ borderRadius });
  },

  setDensity: (density) => {
    kvStorage.setString(STORAGE_KEYS.LAYOUT_DENSITY, density);
    set({ density });
  },

  setSmoothAnimations: (smoothAnimations) => {
    kvStorage.setString(STORAGE_KEYS.SMOOTH_ANIMATIONS, String(smoothAnimations));
    set({ smoothAnimations });
  },

  setBoldFocusRings: (boldFocusRings) => {
    kvStorage.setString(STORAGE_KEYS.BOLD_FOCUS_RINGS, String(boldFocusRings));
    set({ boldFocusRings });
  },

  openThemeModal: () => set({ isThemeModalOpen: true }),
  closeThemeModal: () => set({ isThemeModalOpen: false }),

  resetThemeDefaults: () => {
    const defaultHex = ACCENT_PALETTES[BRAND_DEFAULT_ACCENT].hex;
    kvStorage.setString(STORAGE_KEYS.THEME_MODE, 'light');
    kvStorage.setString(STORAGE_KEYS.ACCENT_COLOR, BRAND_DEFAULT_ACCENT);
    kvStorage.setString(STORAGE_KEYS.CUSTOM_COLOR, defaultHex);
    kvStorage.setString(STORAGE_KEYS.FONT_FAMILY, 'Inter');
    kvStorage.setString(STORAGE_KEYS.BORDER_RADIUS, '12');
    kvStorage.setString(STORAGE_KEYS.LAYOUT_DENSITY, 'standard');
    kvStorage.setString(STORAGE_KEYS.SMOOTH_ANIMATIONS, 'true');
    kvStorage.setString(STORAGE_KEYS.BOLD_FOCUS_RINGS, 'false');
    set({
      themeMode: 'light',
      accentColor: BRAND_DEFAULT_ACCENT,
      customColor: defaultHex,
      fontFamily: 'Inter',
      borderRadius: 12,
      density: 'standard',
      smoothAnimations: true,
      boldFocusRings: false,
    });
  },

  setLocale: (locale) => {
    kvStorage.setString(STORAGE_KEYS.LOCALE, locale);
    set({ locale });
  },

  showToast: ({ message, title, variant = 'info', durationMs = 3200 }) =>
    set({
      currentToast: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        message,
        variant,
        durationMs,
      },
    }),

  dismissToast: () => set({ currentToast: null }),
}));
