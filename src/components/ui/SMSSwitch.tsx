import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';

export interface SMSSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSSwitch({
  value,
  onValueChange,
  label,
  description,
  disabled = false,
  style,
  testID,
}: SMSSwitchProps) {
  const theme = useSmsTheme();

  const handleToggle = (next: boolean) => {
    if (disabled || next === value) return;
    onValueChange(next);
  };

  return (
    <View
      style={[
        styles.row,
        !(label || description) ? styles.compactRow : null,
        { opacity: disabled ? 0.55 : 1 },
        style,
      ]}
    >
      {label || description ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label ?? 'Toggle switch'}
          disabled={disabled}
          onPress={() => handleToggle(!value)}
          style={styles.textWrap}
        >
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
        </Pressable>
      ) : null}

      <Switch
        testID={testID}
        accessibilityRole="switch"
        accessibilityLabel={label ?? 'Toggle switch'}
        accessibilityState={{ checked: value, disabled }}
        value={value}
        onValueChange={handleToggle}
        disabled={disabled}
        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  compactRow: { minHeight: 34 },
  textWrap: { flex: 1, marginRight: 12 },
});
