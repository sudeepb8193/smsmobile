import {
  ACCENT_PALETTES,
  BRAND_DEFAULT_ACCENT,
  SLATE_NEUTRAL_SCALE,
  createRadiusScale,
  createSmsTheme,
  createSpacingScale,
  createTypography,
  darkTheme,
  generatePaletteFromHex,
  lightTheme,
} from '@/theme';

describe('Theme Configuration', () => {
  it('defaults brand accent to deep purple from web palette', () => {
    expect(BRAND_DEFAULT_ACCENT).toBe('purple');
    expect(lightTheme.colors.primary).toBe(ACCENT_PALETTES.purple.shades[700]);
    expect(lightTheme.colors.primaryDeep).toBe(ACCENT_PALETTES.purple.shades[800]);
    expect(darkTheme.colors.primary).toBe(ACCENT_PALETTES.purple.shades[500]);
  });

  it('uses white/neutral light surfaces and obsidian dark surfaces aligned with web tailwind.config.js', () => {
    expect(lightTheme.isDark).toBe(false);
    expect(lightTheme.colors.background).toBe('#F8FAFC');
    expect(lightTheme.colors.surface).toBe('#FFFFFF');

    expect(darkTheme.isDark).toBe(true);
    expect(darkTheme.colors.background).toBe('#08080A');
    expect(darkTheme.colors.card).toBe('#141417');
    expect(darkTheme.colors.border).toBe('#26262C');
    expect(SLATE_NEUTRAL_SCALE[50]).toBe('#F9F9FB');
    expect(SLATE_NEUTRAL_SCALE[950]).toBe('#08080A');
  });

  it('includes subtle gold accents and semantic tokens in both modes', () => {
    expect(lightTheme.colors.gold).toBe('#D4AF37');
    expect(darkTheme.colors.gold).toBe('#F59E0B');
    expect(lightTheme.colors.success).toBe('#10B981');
    expect(lightTheme.colors.danger).toBe('#EF4444');
  });

  it('creates custom theme variants from all 10 web ACCENT_PALETTES and custom hex colors', () => {
    expect(Object.keys(ACCENT_PALETTES)).toHaveLength(10);

    const emerald = createSmsTheme('light', 'emerald');
    expect(emerald.accent).toBe('emerald');
    expect(emerald.colors.primary).toBe(ACCENT_PALETTES.emerald.shades[700]);

    const generated = generatePaletteFromHex('#14B8A6');
    expect(generated[500]).toBe('#14B8A6');
    const customTheme = createSmsTheme('dark', 'custom', {
      customColor: '#14B8A6',
      fontFamily: 'Outfit',
      borderRadius: 16,
      density: 'tight',
      smoothAnimations: false,
      boldFocusRings: true,
    });
    expect(customTheme.colors.primary).toBe('#14B8A6');
    expect(customTheme.colors.primarySoft).toBe('rgba(20, 184, 166, 0.16)');
    expect(customTheme.typography.fontFamilyKey).toBe('Outfit');
    expect(customTheme.radius.md).toBe(16);
    expect(customTheme.spacing.base).toBeLessThan(lightTheme.spacing.base);
    expect(customTheme.smoothAnimations).toBe(false);
    expect(customTheme.boldFocusRings).toBe(true);
  });

  it('computes dynamic radius, density, and typography scales matching web customizer options', () => {
    expect(createRadiusScale(4).md).toBe(4);
    expect(createRadiusScale(8).md).toBe(8);
    expect(createRadiusScale(12).md).toBe(12);
    expect(createRadiusScale(16).md).toBe(16);

    expect(createSpacingScale('relaxed').base).toBe(20);
    expect(createSpacingScale('standard').base).toBe(16);
    expect(createSpacingScale('tight').base).toBe(13);

    expect(createTypography('Plus Jakarta Sans').fontFamilyKey).toBe('Plus Jakarta Sans');
  });
});
