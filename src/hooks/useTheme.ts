import { useSmsTheme } from '@/theme';
import { useUiStore } from '@/store/uiStore';

export function useTheme() {
  const theme = useSmsTheme();
  const themeMode = useUiStore((s) => s.themeMode);
  const accentColor = useUiStore((s) => s.accentColor);
  const customColor = useUiStore((s) => s.customColor);
  const fontFamily = useUiStore((s) => s.fontFamily);
  const borderRadius = useUiStore((s) => s.borderRadius);
  const density = useUiStore((s) => s.density);
  const smoothAnimations = useUiStore((s) => s.smoothAnimations);
  const boldFocusRings = useUiStore((s) => s.boldFocusRings);
  const isThemeModalOpen = useUiStore((s) => s.isThemeModalOpen);

  const setThemeMode = useUiStore((s) => s.setThemeMode);
  const toggleThemeMode = useUiStore((s) => s.toggleThemeMode);
  const setAccentColor = useUiStore((s) => s.setAccentColor);
  const setCustomColor = useUiStore((s) => s.setCustomColor);
  const setFontFamily = useUiStore((s) => s.setFontFamily);
  const setBorderRadius = useUiStore((s) => s.setBorderRadius);
  const setDensity = useUiStore((s) => s.setDensity);
  const setSmoothAnimations = useUiStore((s) => s.setSmoothAnimations);
  const setBoldFocusRings = useUiStore((s) => s.setBoldFocusRings);
  const openThemeModal = useUiStore((s) => s.openThemeModal);
  const closeThemeModal = useUiStore((s) => s.closeThemeModal);
  const resetThemeDefaults = useUiStore((s) => s.resetThemeDefaults);

  return {
    theme,
    themeMode,
    accentColor,
    customColor,
    fontFamily,
    borderRadius,
    density,
    smoothAnimations,
    boldFocusRings,
    isThemeModalOpen,
    setThemeMode,
    toggleThemeMode,
    setAccentColor,
    setCustomColor,
    setFontFamily,
    setBorderRadius,
    setDensity,
    setSmoothAnimations,
    setBoldFocusRings,
    openThemeModal,
    closeThemeModal,
    resetThemeDefaults,
  };
}
