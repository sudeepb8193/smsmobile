import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SmsThemeProvider } from '@/theme';
import { useUiStore } from '@/store/uiStore';
import { ThemeSettingsModal } from '@/features/theme-customizer';

function ConnectedThemeHarness({ children }: { children: ReactNode }) {
  const themeMode = useUiStore((s) => s.themeMode);
  const accentColor = useUiStore((s) => s.accentColor);
  const customColor = useUiStore((s) => s.customColor);
  const fontFamily = useUiStore((s) => s.fontFamily);
  const borderRadius = useUiStore((s) => s.borderRadius);
  const density = useUiStore((s) => s.density);
  const smoothAnimations = useUiStore((s) => s.smoothAnimations);
  const boldFocusRings = useUiStore((s) => s.boldFocusRings);

  return (
    <SafeAreaProvider>
      <SmsThemeProvider
        mode={themeMode}
        accent={accentColor}
        customColor={customColor}
        fontFamily={fontFamily}
        borderRadius={borderRadius}
        density={density}
        smoothAnimations={smoothAnimations}
        boldFocusRings={boldFocusRings}
      >
        {children}
      </SmsThemeProvider>
    </SafeAreaProvider>
  );
}

describe('Mobile Theme Customizer (Web Workspace Aesthetics Parity)', () => {
  beforeEach(async () => {
    await act(async () => {
      useUiStore.getState().resetThemeDefaults();
      useUiStore.getState().openThemeModal();
    });
  });

  afterEach(async () => {
    await act(async () => {
      useUiStore.getState().closeThemeModal();
    });
  });

  it('renders Appearance Mode, 10 Accent Swatches, Custom Hex, Typography, Radius, Density, Accessibility, and Live Preview WITHOUT Dashboard Layout Theme', async () => {
    await render(
      <ConnectedThemeHarness>
        <ThemeSettingsModal />
      </ConnectedThemeHarness>,
    );

    expect(screen.getByText('Workspace Aesthetics')).toBeTruthy();
    expect(screen.getByText('APPEARANCE MODE')).toBeTruthy();
    expect(screen.getByText('BRAND ACCENT COLOR')).toBeTruthy();
    expect(screen.getByText('TYPOGRAPHY & FONT FAMILY')).toBeTruthy();
    expect(screen.getByText('CORNER RADIUS')).toBeTruthy();
    expect(screen.getByText('LAYOUT DENSITY')).toBeTruthy();
    expect(screen.getByTestId('theme-live-preview-card')).toBeTruthy();

    // Explicitly excluded desktop dashboard layout theme options
    expect(screen.queryByText(/Dashboard Layout Theme/i)).toBeNull();
    expect(screen.queryByText('Classic SMS')).toBeNull();
    expect(screen.queryByText('Modern Floating Dashboard')).toBeNull();
  });

  it('applies mode, preset accent, custom hex, font, radius, density, and motion/accessibility preferences persistently', async () => {
    await render(
      <ConnectedThemeHarness>
        <ThemeSettingsModal />
      </ConnectedThemeHarness>,
    );

    await fireEvent.press(screen.getByTestId('theme-mode-dark'));
    expect(useUiStore.getState().themeMode).toBe('dark');

    await fireEvent.press(screen.getByTestId('accent-swatch-emerald'));
    expect(useUiStore.getState().accentColor).toBe('emerald');

    // Tapping Custom Hex Color opens the interactive color spectrum + hue picker
    await fireEvent.press(screen.getByTestId('open-custom-color-picker-btn'));
    expect(screen.getByTestId('custom-color-spectrum-picker')).toBeTruthy();
    expect(screen.getByTestId('custom-color-tone-pad')).toBeTruthy();
    expect(screen.getByTestId('custom-color-hue-bar')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('custom-hex-input'), '#14B8A6');
    await fireEvent.press(screen.getByTestId('custom-hex-apply-btn'));
    expect(useUiStore.getState().accentColor).toBe('custom');
    expect(useUiStore.getState().customColor).toBe('#14B8A6');

    await fireEvent.press(screen.getByTestId('font-option-Outfit'));
    expect(useUiStore.getState().fontFamily).toBe('Outfit');

    await fireEvent.press(screen.getByTestId('radius-option-16'));
    expect(useUiStore.getState().borderRadius).toBe(16);

    await fireEvent.press(screen.getByTestId('density-option-tight'));
    expect(useUiStore.getState().density).toBe('tight');

    await fireEvent.press(screen.getByTestId('theme-bold-focus-switch'));
    expect(useUiStore.getState().boldFocusRings).toBe(true);

    // Reset restores defaults cleanly
    await fireEvent.press(screen.getByTestId('theme-reset-btn'));
    expect(useUiStore.getState().themeMode).toBe('light');
    expect(useUiStore.getState().accentColor).toBe('purple');
    expect(useUiStore.getState().fontFamily).toBe('Inter');
    expect(useUiStore.getState().borderRadius).toBe(12);
    expect(useUiStore.getState().density).toBe('standard');
    expect(useUiStore.getState().boldFocusRings).toBe(false);
  });
});
