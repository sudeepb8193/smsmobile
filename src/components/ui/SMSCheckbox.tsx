import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';

export interface SMSCheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  error?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSCheckbox({
  checked,
  onChange,
  label,
  description,
  error,
  disabled = false,
  style,
  testID,
}: SMSCheckboxProps) {
  const theme = useSmsTheme();

  return (
    <View style={style}>
      <Pressable
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityLabel={label ?? 'Checkbox'}
        accessibilityState={{ checked, disabled }}
        disabled={disabled}
        onPress={() => onChange(!checked)}
        style={[styles.row, { opacity: disabled ? 0.55 : 1 }]}
      >
        <View
          style={[
            styles.box,
            {
              borderRadius: theme.radius.xs,
              borderColor: error
                ? theme.colors.danger
                : checked
                  ? theme.colors.primary
                  : theme.colors.border,
              backgroundColor: checked ? theme.colors.primary : theme.colors.input,
            },
          ]}
        >
          {checked ? <Check size={14} strokeWidth={3} color={theme.colors.onPrimary} /> : null}
        </View>

        {(label || description) ? (
          <View style={styles.textWrap}>
            {label ? (
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                {label}
              </Text>
            ) : null}
            {description ? (
              <Text
                style={{
                  marginTop: 2,
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  lineHeight: 16,
                }}
              >
                {description}
              </Text>
            ) : null}
          </View>
        ) : null}
      </Pressable>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            marginTop: 4,
            color: theme.colors.danger,
            fontSize: theme.typography.fontSizes.xs,
          }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 32 },
  box: { width: 22, height: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  textWrap: { flex: 1, marginLeft: 10 },
});
