import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, type SMSBadgeVariant } from '@/components/ui/SMSBadge';
import { SMSBottomSheet } from '@/components/ui/SMSBottomSheet';
import { SMSButton } from '@/components/ui/SMSButton';
import { FieldWrapper } from './FieldWrapper';
import { SMSSearchInput } from './SMSSearchInput';

export interface SMSDropdownOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
  badge?: string | null;
  badgeVariant?: SMSBadgeVariant;
  disabled?: boolean;
}

export interface SMSDropdownProps<T extends string = string> {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  placeholder?: string;
  options: readonly SMSDropdownOption<T>[];
  value?: T | null;
  onChange?: (value: T) => void;
  isMulti?: boolean;
  selectedValues?: readonly T[];
  onMultiChange?: (values: T[]) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  onSearchChange?: (text: string) => void;
  disableClientFilter?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSDropdown<T extends string = string>({
  label,
  required,
  helperText,
  error,
  placeholder = 'Select an option',
  options,
  value,
  onChange,
  isMulti = false,
  selectedValues = [],
  onMultiChange,
  searchable = false,
  searchPlaceholder = 'Search options...',
  onSearchChange,
  disableClientFilter = false,
  isLoading = false,
  disabled = false,
  containerStyle,
  testID,
}: SMSDropdownProps<T>) {
  const theme = useSmsTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => (isMulti ? null : options.find((opt) => opt.value === value) ?? null),
    [isMulti, options, value],
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (disableClientFilter || !trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        opt.description?.toLowerCase().includes(trimmed),
    );
  }, [options, query, disableClientFilter]);

  const handleSearchInput = (nextText: string) => {
    setQuery(nextText);
    onSearchChange?.(nextText);
  };

  const handleToggleItem = (optValue: T) => {
    if (isMulti) {
      const exists = selectedValues.includes(optValue);
      const next = exists
        ? selectedValues.filter((v) => v !== optValue)
        : [...selectedValues, optValue];
      onMultiChange?.(next);
      return;
    }
    onChange?.(optValue);
    setOpen(false);
  };

  const triggerText = isMulti
    ? selectedValues.length > 0
      ? `${selectedValues.length} selected — tap to manage`
      : placeholder
    : selectedOption
      ? selectedOption.label
      : placeholder;

  const hasTriggerValue = isMulti ? selectedValues.length > 0 : Boolean(selectedOption);

  return (
    <FieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      containerStyle={containerStyle}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => {
          setQuery('');
          onSearchChange?.('');
          setOpen(true);
        }}
        style={[
          styles.trigger,
          {
            minHeight: theme.touchTargets.buttonHeightMd,
            borderRadius: theme.radius.md,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            backgroundColor: disabled ? theme.colors.cardHover : theme.colors.input,
            opacity: disabled ? 0.65 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.triggerText,
            {
              color: hasTriggerValue ? theme.colors.textPrimary : theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.base,
            },
          ]}
        >
          {triggerText}
        </Text>
        <ChevronDown size={18} color={theme.colors.textMuted} />
      </Pressable>

      <SMSBottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? 'Select option'}
        footer={
          isMulti ? (
            <SMSButton
              title={`Done (${selectedValues.length} selected)`}
              variant="primary"
              fullWidth
              onPress={() => setOpen(false)}
            />
          ) : undefined
        }
      >
        {searchable ? (
          <View style={styles.searchWrap}>
            <SMSSearchInput
              value={query}
              onChangeText={handleSearchInput}
              placeholder={searchPlaceholder}
            />
          </View>
        ) : null}

        {isLoading && filteredOptions.length === 0 ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: theme.typography.fontSizes.sm }}>
              Searching...
            </Text>
          </View>
        ) : filteredOptions.length === 0 ? (
          <Text
            style={{
              textAlign: 'center',
              paddingVertical: 24,
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.md,
            }}
          >
            No matching options
          </Text>
        ) : (
          <View style={styles.optionsList}>
            {filteredOptions.map((option) => {
              const isSelected = isMulti
                ? selectedValues.includes(option.value)
                : option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: Boolean(option.disabled) }}
                  disabled={option.disabled}
                  onPress={() => handleToggleItem(option.value)}
                  style={[
                    styles.optionItem,
                    {
                      borderRadius: theme.radius.md,
                      backgroundColor: isSelected ? theme.colors.primarySoft : 'transparent',
                      opacity: option.disabled ? 0.45 : 1,
                    },
                  ]}
                >
                  <View style={styles.optionTextWrap}>
                    <View style={styles.optionLabelRow}>
                      <Text
                        style={{
                          flex: 1,
                          color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.base,
                          fontWeight: isSelected
                            ? theme.typography.fontWeights.semibold
                            : theme.typography.fontWeights.medium,
                        }}
                      >
                        {option.label}
                      </Text>
                      {option.badge ? (
                        <SMSBadge
                          label={option.badge}
                          variant={option.badgeVariant ?? 'neutral'}
                          size="sm"
                        />
                      ) : null}
                    </View>
                    {option.description ? (
                      <Text
                        style={{
                          marginTop: 2,
                          color: theme.colors.textMuted,
                          fontSize: theme.typography.fontSizes.xs,
                        }}
                      >
                        {option.description}
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? <Check size={18} color={theme.colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </SMSBottomSheet>
    </FieldWrapper>
  );
}

export const SelectField = SMSDropdown;

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.25,
    paddingHorizontal: 14,
  },
  triggerText: { flex: 1, marginRight: 8 },
  searchWrap: { marginBottom: 12 },
  loadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 20,
  },
  optionsList: { gap: 6 },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionTextWrap: { flex: 1, marginRight: 10 },
  optionLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
