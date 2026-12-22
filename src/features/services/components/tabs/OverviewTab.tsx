import { StyleSheet, Text, View } from 'react-native';
import {
  Building,
  Clock,
  DollarSign,
  Edit2,
  Layers,
  Tag,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSCard, SMSIconButton } from '@/components/ui';
import type { ServiceRecord } from '../../types';
import { ServicePortalPreview } from '../ServicePortalPreview';

export interface OverviewTabProps {
  service: ServiceRecord;
  activeBranchName?: string | null;
  canEdit: boolean;
  onEditBasics?: () => void;
}

export function OverviewTab({
  service,
  activeBranchName,
  canEdit,
  onEditBasics,
}: OverviewTabProps) {
  const theme = useSmsTheme();

  const basePrice = Number(service.basePriceAmount) || 0;
  const discount = Number(service.defaultDiscountPercentage) || 0;
  const hasDiscount = discount > 0 && discount <= 100;
  const discountedPrice = hasDiscount
    ? Math.round(basePrice * (1 - discount / 100) * 100) / 100
    : basePrice;

  const categoryName = service.category?.name || 'Uncategorized';
  const categoryThumb =
    service.category?.serviceCategoryMedia?.find(
      (m) => m.mediaType === 'thumbnail',
    )?.mediaUrl ||
    service.category?.media?.find((m) => m.mediaType === 'thumbnail')
      ?.mediaUrl ||
    '';

  const statusVariant =
    service.status === 'active'
      ? 'success'
      : service.status === 'discontinued'
        ? 'danger'
        : 'warning';

  return (
    <View testID="service-overview-tab" style={styles.container}>
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerText}>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                textTransform: 'uppercase',
              }}
            >
              {categoryName}
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.lg,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 2,
              }}
            >
              {service.name}
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontFamily: 'monospace',
                marginTop: 2,
              }}
            >
              Slug: /{service.slug}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <SMSBadge
              label={service.status.toUpperCase()}
              variant={statusVariant}
              size="sm"
            />
            {canEdit && onEditBasics ? (
              <SMSIconButton
                testID="overview-edit-basics-btn"
                accessibilityLabel="Edit service basics"
                variant="outline"
                onPress={onEditBasics}
                icon={<Edit2 size={15} color={theme.colors.primary} />}
              />
            ) : null}
          </View>
        </View>

        {service.description ? (
          <View
            style={[
              styles.descriptionBox,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 18,
              }}
            >
              {service.description}
            </Text>
          </View>
        ) : null}

        {activeBranchName ? (
          <View
            style={[
              styles.branchBanner,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.branchBannerLeft}>
              <Building size={16} color={theme.colors.primary} />
              <View style={styles.flex1}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Active Branch: {activeBranchName}
                </Text>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 11,
                    marginTop: 1,
                  }}
                >
                  {service.resolvedBranchPrice?.isOverride
                    ? 'Branch-specific override applied'
                    : 'Standard organization rate applied'}
                </Text>
              </View>
            </View>
            <View style={styles.branchBannerRight}>
              <Text
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                ₹{service.resolvedBranchPrice?.priceAmount ?? basePrice}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                {service.resolvedBranchPrice?.durationMinutes ??
                  service.baseDurationMinutes}{' '}
                mins
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.metricsGrid}>
          <View
            style={[
              styles.metricTile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
              BASE PRICE
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 4,
              }}
            >
              ₹{basePrice}
            </Text>
            {hasDiscount ? (
              <Text
                style={{
                  color: theme.colors.success,
                  fontSize: 10,
                  fontWeight: theme.typography.fontWeights.bold,
                  marginTop: 2,
                }}
              >
                ₹{discountedPrice} ({discount}% off)
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.metricTile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
              DURATION
            </Text>
            <View style={styles.durationVal}>
              <Clock size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {service.baseDurationMinutes}m
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, marginTop: 2 }}>
              Standard slot
            </Text>
          </View>

          <View
            style={[
              styles.metricTile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
              TAX POLICY
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 4,
              }}
            >
              {service.isTaxInclusive ? 'Inclusive' : 'Exclusive'}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, marginTop: 2 }}>
              {service.taxRateOverridePercentage
                ? `${service.taxRateOverridePercentage}% Override`
                : 'Org Default Tax'}
            </Text>
          </View>

          <View
            style={[
              styles.metricTile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
              BOOKING CHANNEL
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 4,
              }}
            >
              {service.onlineBookingEnabled
                ? 'Online & Walk-in'
                : 'Walk-in Only'}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, marginTop: 2 }}>
              {service.onlineBookingEnabled
                ? 'Available on portal'
                : 'Internal POS only'}
            </Text>
          </View>
        </View>
      </SMSCard>

      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <Layers size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Service Integration Status
          </Text>
        </View>

        <View style={styles.integrationList}>
          <View
            style={[
              styles.integrationRow,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.integrationLeft}>
              <Building size={15} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                Branch Availability
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {(service.serviceBranchAvailability?.length ?? 0) > 0
                ? `${service.serviceBranchAvailability!.length} Restricted`
                : 'All Branches'}
            </Text>
          </View>

          <View
            style={[
              styles.integrationRow,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.integrationLeft}>
              <DollarSign size={15} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                Branch Price Overrides
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {service.serviceBranchPricing?.length ?? 0} Override(s)
            </Text>
          </View>

          <View
            style={[
              styles.integrationRow,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.integrationLeft}>
              <Users size={15} color={theme.colors.info} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                Assigned Stylists
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {service._count?.staffServices ?? 0} Staff Member(s)
            </Text>
          </View>

          <View
            style={[
              styles.integrationRow,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.integrationLeft}>
              <Tag size={15} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                Commission Defaults
              </Text>
            </View>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {service.serviceCommissionDefaults?.isCommissionEligible === false
                ? 'Ineligible (0%)'
                : `${service.serviceCommissionDefaults?.commissionValue ?? 0}${service.serviceCommissionDefaults?.commissionType === 'fixed' ? '₹' : '%'} Default`}
            </Text>
          </View>
        </View>
      </SMSCard>

      <ServicePortalPreview
        name={service.name}
        categoryName={categoryName}
        description={service.description}
        basePrice={service.basePriceAmount}
        durationMinutes={service.baseDurationMinutes}
        defaultDiscount={service.defaultDiscountPercentage ?? 0}
        onlineBookingEnabled={service.onlineBookingEnabled}
        status={service.status}
        thumbnailUrl={service.effectiveThumbnail ?? ''}
        categoryThumbnailUrl={categoryThumb}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  card: { gap: 12 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  descriptionBox: { padding: 12, borderWidth: 1 },
  branchBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  branchBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  flex1: { flex: 1 },
  branchBannerRight: { alignItems: 'flex-end' },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricTile: {
    width: '48%',
    flexGrow: 1,
    padding: 10,
    borderWidth: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  durationVal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  integrationList: { gap: 8 },
  integrationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 11,
    borderWidth: 1,
  },
  integrationLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
