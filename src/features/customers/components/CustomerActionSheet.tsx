import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Eye,
  GitMerge,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui';
import type { CustomerRecord } from '../types';

export interface CustomerActionSheetProps {
  visible: boolean;
  customer: CustomerRecord | null;
  onClose: () => void;
  onViewProfile: (customer: CustomerRecord) => void;
  onChangeStatus?: (customer: CustomerRecord) => void;
  onMergeWith?: (customer: CustomerRecord) => void;
  onArchive?: (customer: CustomerRecord) => void;
}

export function CustomerActionSheet({
  visible,
  customer,
  onClose,
  onViewProfile,
  onChangeStatus,
  onMergeWith,
  onArchive,
}: CustomerActionSheetProps) {
  const theme = useSmsTheme();

  if (!customer) return null;

  const actions = [
    {
      key: 'view',
      label: 'View Customer Profile',
      icon: <Eye size={18} color={theme.colors.primary} />,
      onPress: () => {
        onClose();
        onViewProfile(customer);
      },
      danger: false,
    },
    ...(onChangeStatus
      ? [
          {
            key: 'status',
            label: 'Change Status',
            icon: <ShieldAlert size={18} color={theme.colors.warning} />,
            onPress: () => {
              onClose();
              onChangeStatus(customer);
            },
            danger: false,
          },
        ]
      : []),
    ...(onMergeWith
      ? [
          {
            key: 'merge',
            label: 'Merge with Another Profile',
            icon: <GitMerge size={18} color={theme.colors.info} />,
            onPress: () => {
              onClose();
              onMergeWith(customer);
            },
            danger: false,
          },
        ]
      : []),
    ...(onArchive
      ? [
          {
            key: 'archive',
            label: 'Archive Customer',
            icon: <Trash2 size={18} color={theme.colors.danger} />,
            onPress: () => {
              onClose();
              onArchive(customer);
            },
            danger: true,
          },
        ]
      : []),
  ];

  return (
    <SMSBottomSheet
      visible={visible}
      onClose={onClose}
      title={customer.fullName}
    >
      <View style={styles.list}>
        {actions.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            {item.icon}
            <Text
              style={{
                color: item.danger
                  ? theme.colors.danger
                  : theme.colors.textPrimary,
                fontWeight: '600',
                fontSize: 14,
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
  list: { gap: 8, paddingBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
