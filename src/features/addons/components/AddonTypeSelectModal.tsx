import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  Clock,
  Package,
  ShoppingBag,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton, SMSModal } from '@/components/ui';
import type { AddonType } from '../types';

export interface AddonTypeSelectModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectType: (addonType: AddonType) => void;
}

const ADDON_TYPE_OPTIONS: {
  type: AddonType;
  title: string;
  badge: string;
  description: string;
  highlights: readonly string[];
}[] = [
  {
    type: 'service_addon',
    title: 'Service Add-on',
    badge: 'Extends Appointment Time',
    description:
      'An extra service-like treatment added to a booking (e.g. Scalp Massage, Hair Wash, Express Booster). Requires duration in minutes.',
    highlights: [
      'Mandatory duration (minutes)',
      'Extends appointment slot',
      'Configurable for online booking',
    ],
  },
  {
    type: 'product_addon',
    title: 'Product Add-on',
    badge: 'Checkout / Retail Extra',
    description:
      'A small product upsell offered during booking or POS checkout (e.g. Premium Conditioner, Hair Serum). Optional link to catalog product.',
    highlights: [
      'No appointment duration added',
      'Optional catalog product link',
      'Supports branch stock sync',
    ],
  },
];

export function AddonTypeSelectModal({
  visible,
  onClose,
  onSelectType,
}: AddonTypeSelectModalProps) {
  const theme = useSmsTheme();

  return (
    <SMSModal
      testID="addon-type-select-modal"
      visible={visible}
      onClose={onClose}
      title="Select Add-on Type"
      footer={
        <SMSButton
          title="Cancel"
          variant="outline"
          onPress={onClose}
          fullWidth
        />
      }
    >
      <View style={styles.stack}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 18,
          }}
        >
          Choose the type of add-on to create. Add-on type determines duration
          rules, product catalog linking, and stock synchronization behavior,
          and cannot be changed later.
        </Text>

        {ADDON_TYPE_OPTIONS.map((opt) => {
          const isService = opt.type === 'service_addon';
          return (
            <Pressable
              key={opt.type}
              testID={`select-addon-type-${opt.type}`}
              accessibilityRole="button"
              onPress={() => onSelectType(opt.type)}
              style={({ pressed }) => [
                styles.optionCard,
                {
                  backgroundColor: pressed
                    ? theme.colors.primarySoft
                    : theme.colors.surface,
                  borderColor: pressed
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radius.xl,
                },
              ]}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  {isService ? (
                    <Sparkles size={20} color={theme.colors.primary} />
                  ) : (
                    <Package size={20} color={theme.colors.primary} />
                  )}
                </View>
                <SMSBadge label={opt.badge} variant="neutral" size="sm" />
              </View>

              <View style={styles.textBlock}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {opt.title}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                    lineHeight: 17,
                  }}
                >
                  {opt.description}
                </Text>
              </View>

              <View style={styles.highlights}>
                {opt.highlights.map((h) => (
                  <View key={h} style={styles.highlightRow}>
                    {isService ? (
                      <Clock size={13} color={theme.colors.primary} />
                    ) : (
                      <ShoppingBag size={13} color={theme.colors.primary} />
                    )}
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.xs,
                      }}
                    >
                      {h}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.ctaRow}>
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Continue with {opt.title}
                </Text>
                <ArrowRight size={14} color={theme.colors.primary} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  optionCard: {
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: { gap: 4 },
  highlights: { gap: 6 },
  highlightRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingTop: 2,
  },
});
