import { useMemo, useState } from 'react';
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Monitor,
  Moon,
  Palette,
  Pipette,
  RotateCcw,
  Sliders,
  Sun,
  Type,
} from 'lucide-react-native';
import {
  ACCENT_PALETTES,
  BORDER_RADIUS_OPTIONS,
  DENSITY_OPTIONS,
  FONT_FAMILY_OPTIONS,
  hexToHsl,
  hslToHex,
  normalizeHexColor,
} from '@/theme';
import { useTheme, useToast } from '@/hooks';
import { SMSBadge, SMSButton, SMSModal, SMSSwitch } from '@/components/ui';
import type { AccentColorKey, ThemeMode } from '@/types';

const CUSTOM_HEX_QUICK_SWATCHES: readonly string[] = [
  '#9333EA',
  '#E11D48',
  '#0D9488',
  '#D97706',
  '#0284C7',
  '#DB2777',
  '#4F46E5',
  '#16A34A',
];

const APPEARANCE_MODES: readonly {
  key: ThemeMode;
  label: string;
  Icon: typeof Sun;
}[] = [
  { key: 'light', label: 'Light', Icon: Sun },
  { key: 'dark', label: 'Dark', Icon: Moon },
  { key: 'system', label: 'Auto', Icon: Monitor },
];

const HUE_STOPS = [
  { offset: '0%', color: '#FF0000' },
  { offset: '17%', color: '#FFFF00' },
  { offset: '33%', color: '#00FF00' },
  { offset: '50%', color: '#00FFFF' },
  { offset: '67%', color: '#0000FF' },
  { offset: '83%', color: '#FF00FF' },
  { offset: '100%', color: '#FF0000' },
] as const;

interface InlineColorSpectrumPickerProps {
  hex: string;
  onSelectHex: (nextHex: string) => void;
  borderColor: string;
  thumbBorderColor: string;
}

function InlineColorSpectrumPicker({
  hex,
  onSelectHex,
  borderColor,
  thumbBorderColor,
}: InlineColorSpectrumPickerProps) {
  const { h, s, l } = useMemo(() => hexToHsl(hex), [hex]);
  const [hueWidth, setHueWidth] = useState(280);
  const [padSize, setPadSize] = useState({ width: 280, height: 132 });

  const applyFromPad = (evt: GestureResponderEvent) => {
    const { locationX, locationY } = evt.nativeEvent;
    const w = Math.max(1, padSize.width);
    const ht = Math.max(1, padSize.height);
    const ratioX = Math.min(1, Math.max(0, locationX / w));
    const ratioY = Math.min(1, Math.max(0, locationY / ht));
    const nextS = 0.15 + ratioX * 0.85;
    const nextL = 0.85 - ratioY * 0.7;
    onSelectHex(hslToHex(h, nextS, nextL));
  };

  const applyFromHue = (evt: GestureResponderEvent) => {
    const { locationX } = evt.nativeEvent;
    const w = Math.max(1, hueWidth);
    const nextHue = Math.min(0.999, Math.max(0, locationX / w));
    const sat = s < 0.15 ? 0.75 : s;
    const lig = l < 0.15 || l > 0.85 ? 0.5 : l;
    onSelectHex(hslToHex(nextHue, sat, lig));
  };

  const pureHueColor = hslToHex(h, 1, 0.5);
  const padThumbX = Math.min(1, Math.max(0, (s - 0.15) / 0.85)) * padSize.width;
  const padThumbY = Math.min(1, Math.max(0, (0.85 - l) / 0.7)) * padSize.height;
  const hueThumbX = Math.min(1, Math.max(0, h)) * hueWidth;

  return (
    <View testID="custom-color-spectrum-picker" style={styles.pickerPanel}>
      {/* 2D Saturation / Lightness Tone Pad */}
      <View
        testID="custom-color-tone-pad"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setPadSize({ width, height });
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={applyFromPad}
        onResponderMove={applyFromPad}
        style={[styles.tonePad, { borderColor }]}
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="pad-sat" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor={pureHueColor} />
            </LinearGradient>
            <LinearGradient id="pad-dark" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
              <Stop offset="50%" stopColor="#000000" stopOpacity={0} />
              <Stop offset="100%" stopColor="#000000" stopOpacity={0.72} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#pad-sat)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#pad-dark)" />
        </Svg>

        <View
          pointerEvents="none"
          style={[
            styles.padThumb,
            {
              backgroundColor: hex,
              borderColor: thumbBorderColor,
              left: Math.max(0, Math.min(padSize.width - 18, padThumbX - 9)),
              top: Math.max(0, Math.min(padSize.height - 18, padThumbY - 9)),
            },
          ]}
        />
      </View>

      {/* Hue Rainbow Bar */}
      <View
        testID="custom-color-hue-bar"
        onLayout={(e) => {
          const { width } = e.nativeEvent.layout;
          if (width > 0) setHueWidth(width);
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={applyFromHue}
        onResponderMove={applyFromHue}
        style={[styles.hueBar, { borderColor }]}
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="hue-rainbow" x1="0%" y1="0%" x2="100%" y2="0%">
              {HUE_STOPS.map((stop) => (
                <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#hue-rainbow)" />
        </Svg>

        <View
          pointerEvents="none"
          style={[
            styles.hueThumb,
            {
              backgroundColor: pureHueColor,
              borderColor: '#FFFFFF',
              left: Math.max(0, Math.min(hueWidth - 18, hueThumbX - 9)),
            },
          ]}
        />
      </View>
    </View>
  );
}

export function ThemeSettingsModal() {
  const {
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
    setAccentColor,
    setCustomColor,
    setFontFamily,
    setBorderRadius,
    setDensity,
    setSmoothAnimations,
    setBoldFocusRings,
    closeThemeModal,
    resetThemeDefaults,
  } = useTheme();
  const { showToast } = useToast();

  const [previewToggle, setPreviewToggle] = useState(true);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const maxScrollHeight = Math.min(540, Math.round(Dimensions.get('window').height * 0.62));
  const displayedHex = hexDraft ?? customColor;
  const activeCustomHex = normalizeHexColor(displayedHex, normalizeHexColor(customColor, '#A855F7'));

  const activeAccentName =
    accentColor === 'custom'
      ? `Custom (${normalizeHexColor(customColor, '#A855F7')})`
      : ACCENT_PALETTES[accentColor]?.name ?? 'Purple';

  const accentEntries = Object.entries(ACCENT_PALETTES) as [
    AccentColorKey,
    (typeof ACCENT_PALETTES)[AccentColorKey],
  ][];

  const handleSelectCustomHex = (nextHex: string, notifyToast = false) => {
    const normalized = normalizeHexColor(nextHex);
    setHexDraft(normalized);
    setCustomColor(normalized);
    setAccentColor('custom');
    if (notifyToast) {
      showToast({
        variant: 'success',
        message: `Custom color applied: ${normalized}`,
      });
    }
  };

  const handleApplyHex = (rawHex?: string) => {
    const candidate = (rawHex ?? displayedHex).trim();
    const formatted = candidate.startsWith('#') ? candidate : `#${candidate}`;
    if (!/^#[0-9A-Fa-f]{6}$/.test(formatted)) {
      showToast({
        variant: 'error',
        message: 'Enter a valid 6-digit hex color (e.g. #A855F7).',
      });
      return;
    }
    handleSelectCustomHex(formatted, true);
  };

  return (
    <SMSModal
      testID="theme-customizer-modal"
      visible={isThemeModalOpen}
      scrollable={false}
      onClose={() => {
        setHexDraft(null);
        closeThemeModal();
      }}
      title="Workspace Aesthetics"
      subtitle="Customize appearance, brand colors, fonts, and layout density"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            testID="theme-reset-btn"
            title="Reset"
            variant="outline"
            size="sm"
            leftIcon={<RotateCcw size={14} color={theme.colors.primary} />}
            onPress={() => {
              setHexDraft(null);
              setPickerOpen(false);
              resetThemeDefaults();
              showToast({ variant: 'info', message: 'Theme restored to SMS defaults.' });
            }}
          />
          <SMSButton
            testID="theme-done-btn"
            title="Done"
            variant="primary"
            size="sm"
            onPress={() => {
              setHexDraft(null);
              closeThemeModal();
            }}
            style={styles.doneBtn}
          />
        </View>
      }
    >
      <ScrollView
        style={{ maxHeight: maxScrollHeight }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* SECTION 1: Appearance Mode (Light / Dark / Auto) */}
        <View style={styles.section}>
          <View style={styles.sectionLabelRow}>
            <Sun size={14} color={theme.colors.primary} />
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
              APPEARANCE MODE
            </Text>
          </View>

          <View
            style={[
              styles.segmentedBox,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {APPEARANCE_MODES.map(({ key, label, Icon }) => {
              const active = themeMode === key;
              return (
                <Pressable
                  key={key}
                  testID={`theme-mode-${key}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setThemeMode(key);
                    showToast({ variant: 'success', message: `Switched to ${label} mode` });
                  }}
                  style={[
                    styles.modeOption,
                    {
                      borderRadius: theme.radius.md,
                      backgroundColor: active ? theme.colors.card : 'transparent',
                      borderColor: active ? theme.colors.border : 'transparent',
                    },
                    active ? theme.shadows.sm : null,
                  ]}
                >
                  <Icon
                    size={15}
                    color={active ? theme.colors.primary : theme.colors.textMuted}
                  />
                  <Text
                    style={{
                      color: active ? theme.colors.textPrimary : theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* SECTION 2: Brand Accent Color Swatches & Custom Color Picker */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderSpread}>
            <View style={styles.sectionLabelRow}>
              <Palette size={14} color={theme.colors.primary} />
              <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                BRAND ACCENT COLOR
              </Text>
            </View>
            <Text
              testID="active-accent-label"
              style={{
                color: theme.colors.primary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {activeAccentName}
            </Text>
          </View>

          <View
            style={[
              styles.swatchGridCard,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {accentEntries.map(([key, palette]) => {
              const isSelected = accentColor === key;
              return (
                <Pressable
                  key={key}
                  testID={`accent-swatch-${key}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setHexDraft(null);
                    setAccentColor(key);
                    showToast({ variant: 'info', message: `Accent theme set to ${palette.name}` });
                  }}
                  style={[
                    styles.swatchCell,
                    {
                      borderRadius: theme.radius.md,
                      backgroundColor: isSelected ? theme.colors.card : 'transparent',
                      borderColor: isSelected ? theme.colors.primary : 'transparent',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.swatchDot,
                      {
                        backgroundColor: palette.hex,
                        borderColor: isSelected ? '#FFFFFF' : 'transparent',
                      },
                    ]}
                  >
                    {isSelected ? <Check size={14} strokeWidth={3} color="#FFFFFF" /> : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: isSelected
                        ? theme.colors.textPrimary
                        : theme.colors.textMuted,
                      fontSize: 10,
                      fontWeight: isSelected
                        ? theme.typography.fontWeights.bold
                        : theme.typography.fontWeights.semibold,
                    }}
                  >
                    {palette.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Interactive Custom Color Wheel / Spectrum + Hex Input */}
          <View
            style={[
              styles.customHexCard,
              {
                backgroundColor: theme.colors.input,
                borderColor:
                  accentColor === 'custom' ? theme.colors.primary : theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.customHexTop}>
              <Pressable
                testID="open-custom-color-picker-btn"
                accessibilityRole="button"
                accessibilityLabel="Open custom color wheel picker"
                onPress={() => setPickerOpen((prev) => !prev)}
                style={styles.customHexInfoRow}
              >
                <View
                  style={[
                    styles.customWheelBadge,
                    {
                      backgroundColor: activeCustomHex,
                      borderColor:
                        accentColor === 'custom'
                          ? theme.colors.primary
                          : theme.colors.border,
                    },
                  ]}
                >
                  {accentColor === 'custom' ? (
                    <Check size={16} strokeWidth={3} color="#FFFFFF" />
                  ) : (
                    <Pipette size={14} color="#FFFFFF" />
                  )}
                </View>
                <View style={styles.customTextCol}>
                  <View style={styles.customHeaderTitleRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      Custom Hex Color
                    </Text>
                    {pickerOpen ? (
                      <ChevronUp size={14} color={theme.colors.primary} />
                    ) : (
                      <ChevronDown size={14} color={theme.colors.textMuted} />
                    )}
                  </View>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                    }}
                  >
                    Tap color box to pick or enter #RRGGBB
                  </Text>
                </View>
              </Pressable>

              <View style={styles.hexInputGroup}>
                <TextInput
                  testID="custom-hex-input"
                  value={displayedHex}
                  maxLength={7}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  placeholder="#A855F7"
                  placeholderTextColor={theme.colors.textMuted}
                  onChangeText={(val) => {
                    setHexDraft(val);
                    const candidate = val.trim().startsWith('#')
                      ? val.trim()
                      : `#${val.trim()}`;
                    if (/^#[0-9A-Fa-f]{6}$/.test(candidate)) {
                      const norm = normalizeHexColor(candidate);
                      setCustomColor(norm);
                      setAccentColor('custom');
                    }
                  }}
                  style={[
                    styles.hexInput,
                    {
                      borderColor: theme.boldFocusRings
                        ? theme.colors.primary
                        : theme.colors.border,
                      backgroundColor: theme.colors.card,
                      color: theme.colors.textPrimary,
                      borderRadius: theme.radius.sm,
                    },
                  ]}
                />
                <SMSButton
                  testID="custom-hex-apply-btn"
                  title="Apply"
                  variant={accentColor === 'custom' ? 'primary' : 'outline'}
                  size="sm"
                  onPress={() => handleApplyHex()}
                />
              </View>
            </View>

            {pickerOpen ? (
              <InlineColorSpectrumPicker
                hex={activeCustomHex}
                onSelectHex={(next) => handleSelectCustomHex(next, false)}
                borderColor={theme.colors.border}
                thumbBorderColor="#FFFFFF"
              />
            ) : null}

            <View style={styles.quickHexRow}>
              {CUSTOM_HEX_QUICK_SWATCHES.map((hex) => (
                <Pressable
                  key={hex}
                  testID={`quick-hex-${hex}`}
                  accessibilityLabel={`Select custom hex ${hex}`}
                  onPress={() => handleApplyHex(hex)}
                  style={[
                    styles.quickHexDot,
                    {
                      backgroundColor: hex,
                      borderColor:
                        accentColor === 'custom' &&
                        normalizeHexColor(customColor) === hex
                          ? theme.colors.textPrimary
                          : 'transparent',
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        {/* SECTION 3: Typography & Font Family */}
        <View style={styles.section}>
          <View style={styles.sectionLabelRow}>
            <Type size={14} color={theme.colors.primary} />
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
              TYPOGRAPHY & FONT FAMILY
            </Text>
          </View>

          <View style={styles.fontGrid}>
            {FONT_FAMILY_OPTIONS.map((opt) => {
              const isSelected = fontFamily === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  testID={`font-option-${opt.key}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setFontFamily(opt.key);
                    showToast({ variant: 'info', message: `Font set to ${opt.label}` });
                  }}
                  style={[
                    styles.fontCard,
                    {
                      borderRadius: theme.radius.md,
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.border,
                      backgroundColor: isSelected
                        ? theme.colors.primarySoft
                        : theme.colors.input,
                    },
                  ]}
                >
                  <View style={styles.fontTextWrap}>
                    <Text
                      style={{
                        color: isSelected
                          ? theme.colors.primary
                          : theme.colors.textPrimary,
                        fontFamily: opt.sans,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 10,
                      }}
                    >
                      {opt.previewNote}
                    </Text>
                  </View>
                  {isSelected ? (
                    <CheckCircle2 size={15} color={theme.colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* SECTION 4: Corner Radius & Layout Density */}
        <View style={styles.section}>
          <View style={styles.sectionLabelRow}>
            <Sliders size={14} color={theme.colors.primary} />
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
              CORNER RADIUS
            </Text>
          </View>
          <View style={styles.radiusGrid}>
            {BORDER_RADIUS_OPTIONS.map(({ val, label }) => {
              const isSelected = borderRadius === val;
              return (
                <Pressable
                  key={val}
                  testID={`radius-option-${val}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setBorderRadius(val)}
                  style={[
                    styles.radiusCard,
                    {
                      borderRadius: Math.max(4, val),
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.border,
                      backgroundColor: isSelected
                        ? theme.colors.primarySoft
                        : theme.colors.input,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isSelected
                        ? theme.colors.primary
                        : theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.semibold,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionLabelRow}>
            <Sliders size={14} color={theme.colors.primary} />
            <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
              LAYOUT DENSITY
            </Text>
          </View>
          <View style={styles.densityStack}>
            {DENSITY_OPTIONS.map(({ key, label, desc }) => {
              const isSelected = density === key;
              return (
                <Pressable
                  key={key}
                  testID={`density-option-${key}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setDensity(key)}
                  style={[
                    styles.densityRow,
                    {
                      borderRadius: theme.radius.md,
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.border,
                      backgroundColor: isSelected
                        ? theme.colors.primarySoft
                        : theme.colors.input,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isSelected
                        ? theme.colors.primary
                        : theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {label}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                    }}
                  >
                    {desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* SECTION 5: Motion & Accessibility */}
        <View
          style={[
            styles.section,
            styles.dividerTop,
            { borderTopColor: theme.colors.border },
          ]}
        >
          <SMSSwitch
            testID="theme-smooth-animations-switch"
            label="Smooth Animations"
            description="Enable fluid spring transitions across buttons and toggles"
            value={smoothAnimations}
            onValueChange={setSmoothAnimations}
          />
          <SMSSwitch
            testID="theme-bold-focus-switch"
            label="Bold Focus Rings"
            description="High-contrast focus outlines for enhanced accessibility"
            value={boldFocusRings}
            onValueChange={setBoldFocusRings}
          />
        </View>

        {/* SECTION 6: Live Preview */}
        <View
          style={[
            styles.section,
            styles.dividerTop,
            { borderTopColor: theme.colors.border },
          ]}
        >
          <View style={styles.sectionHeaderSpread}>
            <View style={styles.sectionLabelRow}>
              <Eye size={14} color={theme.colors.primary} />
              <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
                LIVE PREVIEW
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {fontFamily} • {activeAccentName}
            </Text>
          </View>

          <View
            testID="theme-live-preview-card"
            style={[
              styles.previewCard,
              {
                backgroundColor: theme.colors.input,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.base,
              },
            ]}
          >
            <View style={styles.previewHeader}>
              <View style={styles.previewHeaderText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontFamily: theme.typography.fontFamilies.sans,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Appointment Booking Preview
                </Text>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontFamily: theme.typography.fontFamilies.sans,
                    fontSize: theme.typography.fontSizes.xs,
                    marginTop: 2,
                  }}
                >
                  Live demonstration of your chosen colors, font, and button styles.
                </Text>
              </View>
              <SMSBadge label="Active" variant="primary" size="sm" />
            </View>

            <View
              style={[
                styles.previewActionsRow,
                { borderTopColor: theme.colors.border },
              ]}
            >
              <View style={styles.previewButtons}>
                <SMSButton
                  title="Save Changes"
                  variant="primary"
                  size="sm"
                  onPress={() =>
                    showToast({ variant: 'success', message: 'Theme looks great!' })
                  }
                />
                <SMSButton title="Cancel" variant="outline" size="sm" />
              </View>
              <SMSSwitch
                label="Auto-save"
                value={previewToggle}
                onValueChange={setPreviewToggle}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 18,
    gap: 10,
  },
  dividerTop: {
    borderTopWidth: 1,
    paddingTop: 14,
  },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeaderSpread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  segmentedBox: {
    flexDirection: 'row',
    padding: 5,
    borderWidth: 1,
    gap: 6,
  },
  modeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderWidth: 1,
  },
  swatchGridCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    borderWidth: 1,
    gap: 6,
  },
  swatchCell: {
    width: '18.2%',
    minWidth: 54,
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 3,
    borderWidth: 1.5,
    gap: 5,
  },
  swatchDot: {
    width: 28,
    height: 28,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customHexCard: {
    padding: 10,
    borderWidth: 1,
    gap: 10,
  },
  customHexTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  customHexInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 150,
  },
  customWheelBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customTextCol: {
    flex: 1,
  },
  customHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hexInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hexInput: {
    width: 86,
    height: 36,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '700',
  },
  pickerPanel: {
    gap: 10,
  },
  tonePad: {
    width: '100%',
    height: 132,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  padThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
  },
  hueBar: {
    width: '100%',
    height: 22,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    position: 'relative',
  },
  hueThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2.5,
  },
  quickHexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  quickHexDot: {
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 2,
  },
  fontGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  fontCard: {
    minWidth: '47%',
    flexGrow: 1,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  fontTextWrap: {
    flex: 1,
  },
  radiusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  radiusCard: {
    minWidth: '47%',
    flexGrow: 1,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  densityStack: {
    gap: 8,
  },
  densityRow: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewCard: {
    borderWidth: 1,
    gap: 12,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewHeaderText: {
    flex: 1,
  },
  previewActionsRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 10,
  },
  previewButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  doneBtn: {
    flex: 1,
  },
});
