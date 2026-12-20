import { useSmsTheme } from '@/theme';
import { useUiStore } from '@/store/uiStore';

export function useTheme() {
  const theme = useSmsTheme();
  const themeMode = useUiStore((s) => s.themeMode);
  const accentColor = useUiStore((s) => s.accentColor);
  const setThemeMode = useUiStore((s) => s.setThemeMode);
  const toggleThemeMode = useUiStore((s) => s.toggleThemeMode);
  const setAccentColor = useUiStore((s) => s.setAccentColor);

  return {
    theme,
    themeMode,
    accentColor,
    setThemeMode,
    toggleThemeMode,
    setAccentColor,
  };
}
