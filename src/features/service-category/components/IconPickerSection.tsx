import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSSearchInput } from '@/components/forms';
import { SALON_ICON_CATALOG } from '../constants/iconCatalog';

export interface IconPickerSectionProps {
  value: string;
  onChange: (nextIconKey: string) => void;
  onClose?: () => void;
}

export function IconPickerSection({
  value,
  onChange,
  onClose,
}: IconPickerSectionProps) {
  const theme = useSmsTheme();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set(SALON_ICON_CATALOG.map((item) => item.category));
    return ['All', ...Array.from(set)];
  }, []);

  const filteredIcons = useMemo(() => {
    return SALON_ICON_CATALOG.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.trim().toLowerCase();
      return (
        item.key.includes(term) ||
        item.label.toLowerCase().includes(term) ||
        item.keywords.some((kw) => kw.includes(term))
      );
    });
  }, [searchTerm, selectedCategory]);

  return (
    <View
      testID="category-icon-picker"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
        },
      ]}
    >
      <View
        style={[
          styles.headerRow,
          { borderBottomColor: theme.colors.borderSubtle },
        ]}
      >
        <View style={styles.headerTitleRow}>
          <Sparkles size={14} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Select Curated Salon Icon
          </Text>
        </View>
        {onClose ? (
          <Pressable
            testID="category-icon-picker-close"
            onPress={onClose}
            hitSlop={8}
          >
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Close
            </Text>
          </Pressable>
        ) : null}
      </View>

      <SMSSearchInput
        testID="category-icon-search"
        value={searchTerm}
        onChangeText={setSearchTerm}
        placeholder="Search icons (e.g. hair, facial, spa, nails)..."
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              testID={`icon-cat-chip-${cat}`}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.chip,
                {
                  borderRadius: theme.radius.md,
                  backgroundColor: active
                    ? theme.colors.primary
                    : theme.colors.card,
                  borderColor: active
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                  fontSize: 11,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.grid}>
        {filteredIcons.map((item) => {
          const IconComp = item.icon;
          const isSelected = value === item.key;
          return (
            <Pressable
              key={item.key}
              testID={`icon-option-${item.key}`}
              onPress={() => onChange(item.key)}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.iconTile,
                {
                  borderRadius: theme.radius.md,
                  backgroundColor: isSelected
                    ? theme.colors.primarySoft
                    : theme.colors.card,
                  borderColor: isSelected
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}
            >
              {isSelected ? (
                <View style={styles.selectedCheck}>
                  <Check size={10} color={theme.colors.primary} />
                </View>
              ) : null}
              <IconComp
                size={20}
                color={
                  isSelected
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
              />
              <Text
                numberOfLines={1}
                style={{
                  marginTop: 5,
                  color: isSelected
                    ? theme.colors.primary
                    : theme.colors.textSecondary,
                  fontSize: 10,
                  fontWeight: isSelected
                    ? theme.typography.fontWeights.bold
                    : theme.typography.fontWeights.medium,
                }}
              >
                {item.label.split(' ')[0]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredIcons.length === 0 ? (
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            textAlign: 'center',
            paddingVertical: 12,
          }}
        >
          No matching icons found.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipsRow: {
    gap: 6,
  },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconTile: {
    width: '23%',
    minWidth: 66,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderWidth: 1,
    position: 'relative',
  },
  selectedCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
});
