import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';
import { FieldWrapper } from '@/components/forms/FieldWrapper';

export interface SMSTextareaProps extends Omit<TextInputProps, 'style' | 'multiline'> {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  minHeight?: number;
  showCharCount?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function SMSTextarea({
  label,
  required,
  helperText,
  error,
  disabled = false,
  minHeight = 104,
  showCharCount = false,
  maxLength,
  value,
  onFocus,
  onBlur,
  containerStyle,
  editable,
  accessibilityLabel,
  ...rest
}: SMSTextareaProps) {
  const theme = useSmsTheme();
  const [focused, setFocused] = useState(false);
  const isEditable = editable !== undefined ? editable : !disabled;

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  return (
    <FieldWrapper
      label={label}
      required={required}
      helperText={helperText}
      error={error}
      containerStyle={containerStyle}
    >
      <View
        style={[
          styles.wrapper,
          {
            minHeight,
            borderRadius: theme.radius.md,
            borderColor,
            borderWidth: focused && theme.boldFocusRings ? 2 : 1,
            backgroundColor: disabled ? theme.colors.cardHover : theme.colors.input,
            opacity: disabled ? 0.7 : 1,
          },
        ]}
      >
        <TextInput
          {...rest}
          multiline
          maxLength={maxLength}
          value={value}
          editable={isEditable}
          textAlignVertical="top"
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel={accessibilityLabel ?? label ?? rest.placeholder}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              minHeight: minHeight - 16,
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.base,
            },
          ]}
        />
        {showCharCount ? (
          <Text
            style={[
              styles.counter,
              {
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
              },
            ]}
          >
            {value?.length ?? 0}
            {maxLength ? `/${maxLength}` : ''}
          </Text>
        ) : null}
      </View>
    </FieldWrapper>
  );
}

const styles = StyleSheet.create({
  wrapper: { borderWidth: 1.25, paddingHorizontal: 12, paddingVertical: 10 },
  input: { width: '100%' },
  counter: { alignSelf: 'flex-end', marginTop: 4 },
});
