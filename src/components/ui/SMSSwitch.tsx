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

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label ?? 'Toggle switch'}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={[styles.row, { opacity: disabled ? 0.55 : 1 }, style]}
    >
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

      <Switch
        testID={testID}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
        thumbColor="#FFFFFF"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  textWrap: { flex: 1, marginRight: 12 },
});
