import { useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff, X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { FieldWrapper } from '@/components/forms/FieldWrapper';

export interface SMSInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  clearable?: boolean;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputContainerStyle?: StyleProp<ViewStyle>;
}

export function SMSInput({
  label,
  required,
  helperText,
  error,
  leftIcon,
  rightIcon,
  clearable = false,
  disabled = false,
  secureTextEntry,
  value,
  onChangeText,
  onFocus,
  onBlur,
  containerStyle,
  inputContainerStyle,
  editable,
  accessibilityLabel,
  ...rest
}: SMSInputProps) {
  const theme = useSmsTheme();
  const [focused, setFocused] = useState(false);
  const [isSecureHidden, setIsSecureHidden] = useState(Boolean(secureTextEntry));
  const isEditable = editable !== undefined ? editable : !disabled;

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  const showClear = Boolean(clearable && !disabled && value && value.length > 0 && onChangeText);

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
          styles.inputBox,
          {
            minHeight: theme.touchTargets.buttonHeightMd,
            borderRadius: theme.radius.md,
            borderColor,
            borderWidth: focused && theme.boldFocusRings ? 2 : 1,
            backgroundColor: disabled ? theme.colors.cardHover : theme.colors.input,
            opacity: disabled ? 0.7 : 1,
          },
          inputContainerStyle,
        ]}
      >
        {leftIcon ? <View style={styles.leftSlot}>{leftIcon}</View> : null}

        <TextInput
          {...rest}
          value={value}
          onChangeText={onChangeText}
          editable={isEditable}
          secureTextEntry={secureTextEntry ? isSecureHidden : false}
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
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.base,
            },
          ]}
        />

        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear text"
            onPress={() => onChangeText?.('')}
            style={styles.actionBtn}
          >
            <X size={16} color={theme.colors.textMuted} />
          </Pressable>
        ) : null}

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSecureHidden ? 'Show password' : 'Hide password'}
            onPress={() => setIsSecureHidden((prev) => !prev)}
            style={styles.actionBtn}
          >
            {isSecureHidden ? (
              <Eye size={18} color={theme.colors.textMuted} />
            ) : (
              <EyeOff size={18} color={theme.colors.textMuted} />
            )}
          </Pressable>
        ) : null}

        {rightIcon ? <View style={styles.rightSlot}>{rightIcon}</View> : null}
      </View>
    </FieldWrapper>
  );
}

const styles = StyleSheet.create({
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.25,
    paddingHorizontal: 12,
  },
  leftSlot: { marginRight: 10 },
  rightSlot: { marginLeft: 8 },
  input: { flex: 1, paddingVertical: 10 },
  actionBtn: { padding: 6, marginLeft: 4 },
});
