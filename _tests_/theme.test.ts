import {
  ACCENT_PALETTES,
  BRAND_DEFAULT_ACCENT,
  createSmsTheme,
  darkTheme,
  lightTheme,
} from '@/theme';

describe('Theme Configuration', () => {
  it('defaults brand accent to deep purple from web palette', () => {
    expect(BRAND_DEFAULT_ACCENT).toBe('purple');
    expect(lightTheme.colors.primary).toBe(ACCENT_PALETTES.purple.shades[700]);
    expect(lightTheme.colors.primaryDeep).toBe(ACCENT_PALETTES.purple.shades[800]);
    expect(darkTheme.colors.primary).toBe(ACCENT_PALETTES.purple.shades[500]);
  });

  it('uses white/neutral light surfaces and obsidian dark surfaces aligned with web', () => {
    expect(lightTheme.isDark).toBe(false);
    expect(lightTheme.colors.background).toBe('#F8FAFC');
    expect(lightTheme.colors.surface).toBe('#FFFFFF');

    expect(darkTheme.isDark).toBe(true);
    expect(darkTheme.colors.background).toBe('#08080A');
    expect(darkTheme.colors.card).toBe('#141417');
    expect(darkTheme.colors.border).toBe('#26262C');
  });

  it('includes subtle gold accents and semantic tokens in both modes', () => {
    expect(lightTheme.colors.gold).toBe('#D4AF37');
    expect(darkTheme.colors.gold).toBe('#F59E0B');
    expect(lightTheme.colors.success).toBe('#10B981');
    expect(lightTheme.colors.danger).toBe('#EF4444');
  });

  it('creates custom theme variants from web ACCENT_PALETTES', () => {
    const custom = createSmsTheme('light', 'emerald');
    expect(custom.accent).toBe('emerald');
    expect(custom.colors.primary).toBe(ACCENT_PALETTES.emerald.shades[700]);
  });
});
