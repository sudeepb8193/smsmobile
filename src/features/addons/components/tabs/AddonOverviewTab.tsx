import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  AlertTriangle,
  Building2,
  Clock,
  Globe,
  Layers,
  Package,
  Pencil,
  Percent,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { AddonDetailRecord } from '../../types';
import {
  formatCurrency,
  formatDurationMinutes,
} from '../../utils/addonValidation';

export interface AddonOverviewTabProps {
  addon: AddonDetailRecord;
  canEdit?: boolean;
  onEdit: () => void;
}

export function AddonOverviewTab({
  addon,
  canEdit = false,
  onEdit,
}: AddonOverviewTabProps) {
  const theme = useSmsTheme();
  const isServiceAddon = addon.addonType === 'service_addon';
  const resolvedImageSource = useResolvedImageSource(addon.imageUrl);

  const commissionText = !addon.commissionDefaults
    ? 'Not Configured (0%)'
    : !addon.commissionDefaults.isCommissionEligible
      ? 'Ineligible (₹0.00)'
      : addon.commissionDefaults.commissionType === 'percentage'
        ? `${addon.commissionDefaults.commissionValue}%`
        : `${formatCurrency(addon.commissionDefaults.commissionValue)} / unit`;

  return (
    <View testID="addon-overview-tab" style={styles.stack}>
      {addon.discontinuedProductWarning ? (
        <View
          testID="addon-overview-discontinued-warning"
          style={[
            styles.warningBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <AlertTriangle size={18} color={theme.colors.warning} />
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Discontinued Linked Product Warning
            </Text>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
                lineHeight: 17,
              }}
            >
              {addon.discontinuedProductWarning}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Metric Grid */}
      <View style={styles.metricsGrid}>
        <SMSCard variant="outlined" style={styles.metricCard}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Add-on Type
          </Text>
          <View style={styles.metricRow}>
            {isServiceAddon ? (
              <Sparkles size={15} color={theme.colors.primary} />
            ) : (
              <Package size={15} color={theme.colors.primary} />
            )}
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {isServiceAddon ? 'Service Add-on' : 'Product Add-on'}
            </Text>
          </View>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Selling Price
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.lg,
              fontWeight: theme.typography.fontWeights.bold,
              fontFamily: 'monospace',
            }}
          >
            {formatCurrency(addon.priceAmount)}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            {isServiceAddon ? 'Duration Extension' : 'Catalog Product Link'}
          </Text>
          <View style={styles.metricRow}>
            {isServiceAddon ? (
              <>
                <Clock size={14} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  +{formatDurationMinutes(addon.durationMinutes)}
                </Text>
              </>
            ) : addon.linkedProductId ? (
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {addon.linkedProduct?.name ||
                  `Linked (${addon.linkedProductId.slice(0, 8)}...)`}
              </Text>
            ) : (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                Standalone (No product link)
              </Text>
            )}
          </View>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Online Booking
          </Text>
          <View style={styles.metricRow}>
            <Globe size={14} color={theme.colors.primary} />
            <SMSBadge
              label={
                addon.onlineBookingEnabled ? 'Enabled Online' : 'POS / Desk Only'
              }
              variant={addon.onlineBookingEnabled ? 'success' : 'neutral'}
              size="sm"
            />
          </View>
        </SMSCard>
      </View>

      {/* Definition Summary Card */}
      <SMSCard variant="elevated" style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Add-on Definition
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              Configuration Summary
            </Text>
          </View>

          {canEdit ? (
            <SMSButton
              testID="addon-overview-edit-btn"
              title="Edit Definition"
              variant="outline"
              size="sm"
              leftIcon={<Pencil size={13} color={theme.colors.primary} />}
              onPress={onEdit}
            />
          ) : null}
        </View>

        <View style={styles.descBlock}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 11,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Description
          </Text>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.sm,
              lineHeight: 20,
            }}
          >
            {addon.description || 'No description provided.'}
          </Text>
        </View>

        <View style={styles.scopeList}>
          <View
            style={[
              styles.scopeBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.metricRow}>
              <Layers size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                }}
              >
                Service Scope
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {addon.isUniversalServiceMapping
                ? 'Universal (All Services)'
                : `${addon.serviceMappingsCount} Mapped Service(s)`}
            </Text>
          </View>

          <View
            style={[
              styles.scopeBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.metricRow}>
              <Building2 size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                }}
              >
                Branch Scope
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {addon.hasBranchRestrictions
                ? `${addon.branchRestrictionsCount} Branch Rule(s)`
                : 'All Active Branches'}
            </Text>
          </View>

          <View
            style={[
              styles.scopeBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.metricRow}>
              <Percent size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                }}
              >
                Commission
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {commissionText}
            </Text>
          </View>
        </View>

        <View style={styles.previewWrap}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 11,
              fontWeight: '700',
              textTransform: 'uppercase',
            }}
          >
            Preview Image
          </Text>
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {addon.imageUrl && resolvedImageSource ? (
              <Image
                source={resolvedImageSource}
                accessibilityLabel={addon.name}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
              />
            ) : isServiceAddon ? (
              <Sparkles size={28} color={theme.colors.primary} />
            ) : (
              <Package size={28} color={theme.colors.primary} />
            )}
          </View>
        </View>
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  flex1: { flex: 1 },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    flexBasis: '48%',
    flexGrow: 1,
    gap: 6,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryCard: { gap: 14 },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  descBlock: { gap: 4 },
  scopeList: { gap: 8 },
  scopeBox: {
    padding: 12,
    borderWidth: 1,
    gap: 4,
  },
  previewWrap: { gap: 6 },
  previewBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
