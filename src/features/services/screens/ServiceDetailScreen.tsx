import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building,
  Clock,
  DollarSign,
  Edit2,
  RefreshCw,
  Scissors,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSTabs,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import {
  useServiceDetailsQuery,
  useServiceMutations,
} from '../hooks/useServices';
import { OverviewTab } from '../components/tabs/OverviewTab';
import { PricingTab } from '../components/tabs/PricingTab';
import { MediaTab } from '../components/tabs/MediaTab';
import { BranchAvailabilityTab } from '../components/tabs/BranchAvailabilityTab';
import { CommissionTab } from '../components/tabs/CommissionTab';
import { RequiredProductsTab } from '../components/tabs/RequiredProductsTab';
import { RequiredResourcesTab } from '../components/tabs/RequiredResourcesTab';
import { QuickEditPriceModal } from '../components/QuickEditPriceModal';
import { QuickEditStatusModal } from '../components/QuickEditStatusModal';

export type ServiceDetailTabKey =
  | 'overview'
  | 'pricing'
  | 'media'
  | 'availability'
  | 'commission'
  | 'products'
  | 'resources';

export interface ServiceDetailScreenProps {
  serviceIdOverride?: string;
  initialTab?: ServiceDetailTabKey;
}

function ServiceAvatarThumb({ uri, name }: { uri?: string | null; name: string }) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(uri ?? '');

  return (
    <View
      style={[
        styles.thumbBox,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.xl,
        },
      ]}
    >
      {uri && source ? (
        <Image
          source={source}
          accessibilityLabel={name}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Scissors size={22} color={theme.colors.primary} />
      )}
    </View>
  );
}

export function ServiceDetailScreen({
  serviceIdOverride,
  initialTab = 'overview',
}: ServiceDetailScreenProps = {}) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const serviceId = serviceIdOverride ?? (Array.isArray(id) ? id[0] : id);

  const initialTabFromRoute = (
    Array.isArray(tab) ? tab[0] : tab
  ) as ServiceDetailTabKey | undefined;

  const [activeTab, setActiveTab] = useState<ServiceDetailTabKey>(
    initialTabFromRoute || initialTab,
  );
  const [isQuickPriceOpen, setIsQuickPriceOpen] = useState(false);
  const [isQuickStatusOpen, setIsQuickStatusOpen] = useState(false);

  const { can } = usePermission();
  const canEdit = can('services.edit');
  const { effectiveOrgId, branches, selectedBranch } = useBranch();
  const activeBranch = selectedBranch ?? branches[0] ?? null;
  const activeBranchId = activeBranch?.id ?? null;

  const serviceQuery = useServiceDetailsQuery(
    serviceId,
    effectiveOrgId,
    activeBranchId,
  );
  const mutations = useServiceMutations(effectiveOrgId);

  const tabs = useMemo(
    () => [
      { key: 'overview' as const, label: 'Overview' },
      { key: 'pricing' as const, label: 'Branch Pricing' },
      { key: 'media' as const, label: 'Media & Gallery' },
      { key: 'availability' as const, label: 'Availability' },
      { key: 'commission' as const, label: 'Commission' },
      { key: 'products' as const, label: 'Products (BOM)' },
      { key: 'resources' as const, label: 'Resources' },
    ],
    [],
  );

  const service = serviceQuery.data;
  const statusVariant =
    service?.status === 'active'
      ? 'success'
      : service?.status === 'discontinued'
        ? 'danger'
        : 'warning';

  return (
    <RoutePermissionGate
      title="Service Details"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'services.view',
      }}
    >
      <SMSScreen
        scrollable
        keyboardAware
        header={
          <AppHeader
            testID="service-detail-header"
            title={service?.name ?? 'Service Details'}
            subtitle={
              service?.category?.name
                ? `${service.category.name} • /${service.slug}`
                : 'Service configuration & pricing'
            }
            onBackPress={() => router.back()}
            rightAction={
              <View style={styles.headerActions}>
                <SMSIconButton
                  testID="service-detail-refresh-btn"
                  accessibilityLabel="Refresh service"
                  variant="ghost"
                  onPress={() => void serviceQuery.refetch()}
                  icon={
                    <RefreshCw size={18} color={theme.colors.onPrimary} />
                  }
                />
                {canEdit && service ? (
                  <SMSButton
                    testID="service-detail-edit-btn"
                    title="Edit"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Edit2 size={14} color={theme.colors.primary} />}
                    onPress={() =>
                      router.push(`/(staff)/services/${service.id}/edit` as never)
                    }
                  />
                ) : null}
              </View>
            }
          />
        }
      >
        {serviceQuery.isLoading ? (
          <SMSLoading label="Loading service details..." />
        ) : serviceQuery.isError || !service ? (
          <SMSErrorState
            title="Service Not Found"
            message="The requested service could not be retrieved or has been removed."
            retryLabel="Retry"
            onRetry={() => void serviceQuery.refetch()}
          />
        ) : (
          <View style={styles.content}>
            {/* Top Summary Card */}
            <SMSCard variant="elevated" style={styles.summaryCard}>
              <View style={styles.profileRow}>
                <ServiceAvatarThumb
                  uri={service.effectiveThumbnail}
                  name={service.name}
                />
                <View style={styles.flex1}>
                  <View style={styles.titleBadgeRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.lg,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {service.name}
                    </Text>
                    <SMSBadge
                      label={service.status.toUpperCase()}
                      variant={statusVariant}
                      size="sm"
                    />
                  </View>

                  <View style={styles.metaLine}>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 11,
                        fontFamily: 'monospace',
                      }}
                    >
                      /{service.slug}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      • Base: ₹{service.basePriceAmount}
                    </Text>
                    <View style={styles.durationInline}>
                      <Clock size={12} color={theme.colors.primary} />
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 11 }}
                      >
                        {service.baseDurationMinutes} mins
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {activeBranch ? (
                <View
                  style={[
                    styles.branchResolvedPill,
                    {
                      backgroundColor: service.resolvedBranchPrice?.isOverride
                        ? theme.colors.primarySoft
                        : theme.colors.background,
                      borderColor: service.resolvedBranchPrice?.isOverride
                        ? theme.colors.primaryBorder
                        : theme.colors.border,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <Building
                    size={13}
                    color={
                      service.resolvedBranchPrice?.isOverride
                        ? theme.colors.primary
                        : theme.colors.textMuted
                    }
                  />
                  <Text
                    style={{
                      flex: 1,
                      color: service.resolvedBranchPrice?.isOverride
                        ? theme.colors.primary
                        : theme.colors.textSecondary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    {activeBranch.name}: ₹
                    {service.resolvedBranchPrice?.priceAmount ??
                      service.basePriceAmount}{' '}
                    (
                    {service.resolvedBranchPrice?.durationMinutes ??
                      service.baseDurationMinutes}
                    m) •{' '}
                    {service.resolvedBranchPrice?.isOverride
                      ? 'Branch Override'
                      : 'Base Rate'}
                  </Text>
                </View>
              ) : null}

              {canEdit ? (
                <View style={styles.quickActionBar}>
                  <SMSButton
                    testID="detail-quick-price-btn"
                    title="Quick Price"
                    variant="outline"
                    size="sm"
                    leftIcon={
                      <DollarSign size={14} color={theme.colors.success} />
                    }
                    onPress={() => setIsQuickPriceOpen(true)}
                    style={styles.flex1}
                  />
                  <SMSButton
                    testID="detail-quick-status-btn"
                    title="Status"
                    variant="outline"
                    size="sm"
                    onPress={() => setIsQuickStatusOpen(true)}
                    style={styles.flex1}
                  />
                </View>
              ) : null}
            </SMSCard>

            {/* 7-Tab Navigation */}
            <SMSTabs<ServiceDetailTabKey>
              testID="service-detail-tabs"
              scrollable
              items={tabs}
              activeKey={activeTab}
              onChange={setActiveTab}
            />

            {/* Tab Panels */}
            {activeTab === 'overview' ? (
              <OverviewTab
                service={service}
                activeBranchName={activeBranch?.name}
                canEdit={canEdit}
                onEditBasics={() =>
                  router.push(`/(staff)/services/${service.id}/edit` as never)
                }
              />
            ) : activeTab === 'pricing' ? (
              <PricingTab
                serviceId={service.id}
                organizationId={effectiveOrgId}
                activeBranchId={activeBranchId}
                canEdit={canEdit}
              />
            ) : activeTab === 'media' ? (
              <MediaTab
                service={service}
                organizationId={effectiveOrgId}
                canEdit={canEdit}
              />
            ) : activeTab === 'availability' ? (
              <BranchAvailabilityTab
                serviceId={service.id}
                organizationId={effectiveOrgId}
                activeBranchId={activeBranchId}
                activeBranchName={activeBranch?.name}
                canEdit={canEdit}
              />
            ) : activeTab === 'commission' ? (
              <CommissionTab
                serviceId={service.id}
                organizationId={effectiveOrgId}
                canEdit={canEdit}
              />
            ) : activeTab === 'products' ? (
              <RequiredProductsTab
                serviceId={service.id}
                organizationId={effectiveOrgId}
                canEdit={canEdit}
              />
            ) : (
              <RequiredResourcesTab
                serviceId={service.id}
                organizationId={effectiveOrgId}
                activeBranchId={activeBranchId}
                activeBranchName={activeBranch?.name}
                canEdit={canEdit}
              />
            )}
          </View>
        )}

        <QuickEditPriceModal
          key={service?.id ? `detail-price-${service.id}-${isQuickPriceOpen}` : 'closed-price'}
          visible={isQuickPriceOpen}
          onClose={() => setIsQuickPriceOpen(false)}
          service={service ?? null}
          isLoading={mutations.quickEditPrice.isPending}
          onSave={async (svcId, price) => {
            await mutations.quickEditPrice.mutateAsync({ id: svcId, price });
            setIsQuickPriceOpen(false);
          }}
        />

        <QuickEditStatusModal
          key={service?.id ? `detail-status-${service.id}-${isQuickStatusOpen}` : 'closed-status'}
          visible={isQuickStatusOpen}
          onClose={() => setIsQuickStatusOpen(false)}
          service={service ?? null}
          isLoading={mutations.quickEditStatus.isPending}
          onSave={async (svcId, status) => {
            await mutations.quickEditStatus.mutateAsync({ id: svcId, status });
            setIsQuickStatusOpen(false);
          }}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  content: { gap: 14 },
  summaryCard: { gap: 12 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumbBox: {
    width: 56,
    height: 56,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: { flex: 1 },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  durationInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  branchResolvedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  quickActionBar: { flexDirection: 'row', gap: 10 },
});
