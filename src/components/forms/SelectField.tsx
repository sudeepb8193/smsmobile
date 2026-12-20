import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui/SMSBottomSheet';
import { FieldWrapper } from './FieldWrapper';
import { SMSSearchInput } from './SMSSearchInput';

export interface SMSDropdownOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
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
  onChange: (value: T) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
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
  searchable = false,
  searchPlaceholder = 'Search options...',
  disabled = false,
  containerStyle,
  testID,
}: SMSDropdownProps<T>) {
  const theme = useSmsTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(trimmed) ||
        opt.description?.toLowerCase().includes(trimmed),
    );
  }, [options, query]);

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
              color: selectedOption ? theme.colors.textPrimary : theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.base,
            },
          ]}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <ChevronDown size={18} color={theme.colors.textMuted} />
      </Pressable>

      <SMSBottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? 'Select option'}>
        {searchable ? (
          <View style={styles.searchWrap}>
            <SMSSearchInput value={query} onChangeText={setQuery} placeholder={searchPlaceholder} />
          </View>
        ) : null}

        {filteredOptions.length === 0 ? (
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
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: Boolean(option.disabled) }}
                  disabled={option.disabled}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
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
                    <Text
                      style={{
                        color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.base,
                        fontWeight: isSelected
                          ? theme.typography.fontWeights.semibold
                          : theme.typography.fontWeights.medium,
                      }}
                    >
                      {option.label}
                    </Text>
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
  optionsList: { gap: 6 },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionTextWrap: { flex: 1, marginRight: 10 },
});
