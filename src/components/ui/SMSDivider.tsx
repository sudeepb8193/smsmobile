import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSmsTheme } from '@/theme';

export interface SMSDividerProps {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  spacing?: number;
  style?: StyleProp<ViewStyle>;
}

export function SMSDivider({
  orientation = 'horizontal',
  label,
  spacing = 0,
  style,
}: SMSDividerProps) {
  const theme = useSmsTheme();

  if (orientation === 'vertical') {
    return (
      <View
        style={[
          styles.vertical,
          { backgroundColor: theme.colors.border, marginHorizontal: spacing },
          style,
        ]}
      />
    );
  }

  if (label) {
    return (
      <View style={[styles.labeledRow, { marginVertical: spacing }, style]}>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
        <Text
          style={[
            styles.label,
            {
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            },
          ]}
        >
          {label}
        </Text>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.horizontal,
        { backgroundColor: theme.colors.border, marginVertical: spacing },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  horizontal: { height: StyleSheet.hairlineWidth, width: '100%' },
  vertical: { width: StyleSheet.hairlineWidth, height: '100%' },
  labeledRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  label: { marginHorizontal: 12, textTransform: 'uppercase' },
});
