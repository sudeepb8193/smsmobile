import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSmsTheme } from '@/theme';

export interface SMSTabItem<T extends string = string> {
  key: T;
  label: string;
  badgeCount?: number;
  disabled?: boolean;
}

export interface SMSTabsProps<T extends string = string> {
  items: readonly SMSTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSTabs<T extends string = string>({
  items,
  activeKey,
  onChange,
  scrollable = false,
  style,
  testID,
}: SMSTabsProps<T>) {
  const theme = useSmsTheme();

  const content = items.map((item) => {
    const isActive = item.key === activeKey;
    return (
      <Pressable
        key={item.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive, disabled: Boolean(item.disabled) }}
        disabled={item.disabled}
        onPress={() => onChange(item.key)}
        style={[
          styles.tab,
          !scrollable ? styles.tabFlex : null,
          {
            borderRadius: theme.radius.md,
            backgroundColor: isActive ? theme.colors.card : 'transparent',
            opacity: item.disabled ? 0.45 : 1,
          },
          isActive ? theme.shadows.sm : null,
        ]}
      >
        <Text
          numberOfLines={1}
          style={{
            color: isActive ? theme.colors.primary : theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.sm,
            fontWeight: isActive
              ? theme.typography.fontWeights.bold
              : theme.typography.fontWeights.medium,
          }}
        >
          {item.label}
        </Text>
        {typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
          <View
            style={[
              styles.badge,
              {
                backgroundColor: isActive ? theme.colors.primarySoft : theme.colors.cardHover,
              },
            ]}
          >
            <Text
              style={{
                color: isActive ? theme.colors.primary : theme.colors.textMuted,
                fontSize: 10,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {item.badgeCount}
            </Text>
          </View>
        ) : null}
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <ScrollView
        testID={testID}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.bar,
          { backgroundColor: theme.colors.cardHover, borderRadius: theme.radius.lg },
          style,
        ]}
      >
        {content}
      </ScrollView>
    );
  }

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      style={[
        styles.bar,
        { backgroundColor: theme.colors.cardHover, borderRadius: theme.radius.lg },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 4, gap: 4 },
  tab: { minHeight: 38, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  tabFlex: { flex: 1 },
  badge: { marginLeft: 6, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999 },
});
