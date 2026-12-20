import { create } from 'zustand';
import type { AccentColorKey, ThemeMode } from '@/types';
import { STORAGE_KEYS } from '@/config';
import type { SupportedLocale } from '@/i18n';
import { kvStorage } from '@/lib/storage/kv';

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
  accentColor: AccentColorKey;
  locale: SupportedLocale;
  currentToast: ToastMessage | null;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  setAccentColor: (accent: AccentColorKey) => void;
  setLocale: (locale: SupportedLocale) => void;
  showToast: (options: {
    message: string;
    title?: string;
    variant?: ToastVariant;
    durationMs?: number;
  }) => void;
  dismissToast: () => void;
}

function readInitialThemeMode(): ThemeMode {
  const saved = kvStorage.getString(STORAGE_KEYS.THEME_MODE);
  return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light';
}

export const useUiStore = create<UiState>((set, get) => ({
  themeMode: readInitialThemeMode(),
  accentColor: 'purple',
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
