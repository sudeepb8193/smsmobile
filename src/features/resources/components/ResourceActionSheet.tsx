import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui';

export interface ResourceActionItem {
  key: string;
  label: string;
  icon: ReactNode;
  danger?: boolean;
  onPress: () => void;
}

export interface ResourceActionSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  items: readonly ResourceActionItem[];
  onClose: () => void;
  testID?: string;
}

export function ResourceActionSheet({
  visible,
  title,
  subtitle,
  items,
  onClose,
  testID = 'resource-action-sheet',
}: ResourceActionSheetProps) {
  const theme = useSmsTheme();

  return (
    <SMSBottomSheet
      testID={testID}
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
    >
      <View style={styles.list}>
        {items.map((item) => (
          <Pressable
            key={item.key}
            testID={`resource-action-${item.key}`}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              item.onPress();
            }}
            style={({ pressed }) => [
              styles.row,
              {
                borderRadius: theme.radius.lg,
                borderColor: item.danger
                  ? theme.colors.danger
                  : theme.colors.borderSubtle,
                backgroundColor: pressed
                  ? item.danger
                    ? theme.colors.dangerSoft
                    : theme.colors.cardHover
                  : item.danger
                    ? theme.colors.dangerSoft
                    : theme.colors.surface,
              },
            ]}
          >
            {item.icon}
            <Text
              style={{
                flex: 1,
                color: item.danger
                  ? theme.colors.danger
                  : theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SMSBottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
  },
});
