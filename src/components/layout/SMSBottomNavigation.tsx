import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSmsTheme } from '@/theme';

export interface SMSBottomNavItem<T extends string = string> {
  key: T;
  label: string;
  renderIcon: (props: { color: string; size: number; focused: boolean }) => ReactNode;
  badgeCount?: number;
}

export interface SMSBottomNavigationProps<T extends string = string> {
  items: readonly SMSBottomNavItem<T>[];
  activeKey: T;
  onSelect: (key: T) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSBottomNavigation<T extends string = string>({
  items,
  activeKey,
  onSelect,
  style,
  testID,
}: SMSBottomNavigationProps<T>) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      style={[
        styles.bar,
        theme.shadows.md,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
        style,
      ]}
    >
      {items.map((item) => {
        const focused = item.key === activeKey;
        const color = focused ? theme.colors.primary : theme.colors.textMuted;

        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: focused }}
            onPress={() => onSelect(item.key)}
            style={styles.tab}
          >
            <View
              style={[
                styles.iconPill,
                focused
                  ? { backgroundColor: theme.colors.primarySoft, borderRadius: theme.radius.pill }
                  : null,
              ]}
            >
              {item.renderIcon({ color, size: 20, focused })}
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
                <View style={[styles.badge, { backgroundColor: theme.colors.gold }]}>
                  <Text style={styles.badgeText}>
                    {item.badgeCount > 99 ? '99+' : item.badgeCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={{
                marginTop: 3,
                color,
                fontSize: 11,
                fontWeight: focused
                  ? theme.typography.fontWeights.bold
                  : theme.typography.fontWeights.medium,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, paddingHorizontal: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  iconPill: { paddingHorizontal: 14, paddingVertical: 4, position: 'relative' },
  badge: {
    position: 'absolute',
    top: -2,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#0F172A', fontSize: 9, fontWeight: '800' },
});
