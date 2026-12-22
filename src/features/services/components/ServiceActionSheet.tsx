import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  DollarSign,
  Edit2,
  Eye,
  RefreshCw,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBottomSheet } from '@/components/ui';
import type { ServiceRecord } from '../types';

export interface ServiceActionSheetProps {
  visible: boolean;
  service: ServiceRecord | null;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onView: (service: ServiceRecord) => void;
  onEdit: (service: ServiceRecord) => void;
  onQuickPrice: (service: ServiceRecord) => void;
  onQuickStatus: (service: ServiceRecord) => void;
  onDelete: (service: ServiceRecord) => void;
}

export function ServiceActionSheet({
  visible,
  service,
  canEdit,
  canDelete,
  onClose,
  onView,
  onEdit,
  onQuickPrice,
  onQuickStatus,
  onDelete,
}: ServiceActionSheetProps) {
  const theme = useSmsTheme();

  if (!service) return null;

  const actions = [
    {
      key: 'view',
      label: 'View Details',
      icon: <Eye size={18} color={theme.colors.primary} />,
      onPress: () => onView(service),
      danger: false,
      visible: true,
    },
    {
      key: 'edit',
      label: 'Edit Service',
      icon: <Edit2 size={18} color={theme.colors.primary} />,
      onPress: () => onEdit(service),
      danger: false,
      visible: canEdit,
    },
    {
      key: 'price',
      label: 'Quick Edit Price',
      icon: <DollarSign size={18} color={theme.colors.success} />,
      onPress: () => onQuickPrice(service),
      danger: false,
      visible: canEdit,
    },
    {
      key: 'status',
      label: 'Change Status',
      icon: <RefreshCw size={18} color={theme.colors.warning} />,
      onPress: () => onQuickStatus(service),
      danger: false,
      visible: canEdit,
    },
    {
      key: 'delete',
      label: 'Delete Service',
      icon: <Trash2 size={18} color={theme.colors.danger} />,
      onPress: () => onDelete(service),
      danger: true,
      visible: canDelete,
    },
  ].filter((item) => item.visible);

  return (
    <SMSBottomSheet
      testID="service-action-sheet"
      visible={visible}
      onClose={onClose}
      title={service.name}
      subtitle={`/${service.slug}`}
    >
      <View style={styles.list}>
        {actions.map((item) => (
          <Pressable
            key={item.key}
            testID={`service-action-${item.key}`}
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
