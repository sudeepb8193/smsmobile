import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { useSmsTheme } from '@/theme';

export interface FieldWrapperProps {
  label?: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}

export function FieldWrapper({
  label,
  required,
  helperText,
  error,
  containerStyle,
  children,
}: FieldWrapperProps) {
  const theme = useSmsTheme();
  const hasTrailingAsterisk = typeof label === 'string' && /\s?\*$/.test(label);
  const displayLabel =
    typeof label === 'string' && hasTrailingAsterisk
      ? label.replace(/\s?\*$/, '')
      : label;
  const isRequired = Boolean(required || hasTrailingAsterisk);

  return (
    <View style={[styles.container, containerStyle]}>
      {displayLabel ? (
        <View style={styles.labelRow}>
          <Text
            style={[
              styles.label,
              {
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.semibold,
              },
            ]}
          >
            {displayLabel}
            {isRequired ? <Text style={{ color: theme.colors.danger }}> *</Text> : null}
          </Text>
        </View>
      ) : null}

      {children}

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[
            styles.message,
            {
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.xs,
            },
          ]}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            styles.message,
            {
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
            },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  label: { letterSpacing: 0.1 },
  message: { marginTop: 5, lineHeight: 16 },
});
