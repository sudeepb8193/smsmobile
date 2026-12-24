import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Armchair,
  CalendarOff,
  CheckCircle2,
  CopyPlus,
  DollarSign,
  Layers,
  Plus,
  ShieldAlert,
  Wrench,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { ResourceOverviewResponse } from '../types';
import {
  BLOCK_REASON_META,
  MAINTENANCE_STATUS_META,
  ResourceIcon,
  formatDateNice,
  formatTime12,
} from '../utils/resourceHelpers';

export interface ResourceOverviewTabProps {
  overview?: ResourceOverviewResponse;
  loading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onNavigateTab: (
    tab: 'overview' | 'instances' | 'types' | 'availability' | 'maintenance',
  ) => void;
  onOpenCreateResource: () => void;
  onOpenBulkCreate: () => void;
  onOpenCreateBlock: () => void;
  onOpenCreateMaintenance: () => void;
  canCreateResource?: boolean;
  canManageMaintenance?: boolean;
}

export function ResourceOverviewTab({
  overview,
  loading = false,
  isError = false,
  onRetry,
  onNavigateTab,
  onOpenCreateResource,
  onOpenBulkCreate,
  onOpenCreateBlock,
  onOpenCreateMaintenance,
  canCreateResource = false,
  canManageMaintenance = false,
}: ResourceOverviewTabProps) {
  const theme = useSmsTheme();

  if (loading && !overview) {
    return <SMSLoading label="Loading resource overview..." />;
  }

  if (isError) {
    return (
      <SMSErrorState
        title="Unable to load resource overview"
        message="Could not retrieve branch resource KPIs and schedules."
        retryLabel="Retry"
        onRetry={onRetry}
      />
    );
  }

  const kpis = overview?.kpis || {
    totalResourceTypes: 0,
    activeResourceTypes: 0,
    totalResources: 0,
    activeResources: 0,
    underMaintenanceResources: 0,
    retiredResources: 0,
    blockedTodayCount: 0,
    openMaintenanceCount: 0,
    totalMaintenanceSpend: 0,
  };

  const distribution = overview?.distributionByType || [];
  const maxDist = Math.max(...distribution.map((d) => d.count), 1);

  return (
    <View testID="resource-overview-tab" style={styles.stack}>
      {canCreateResource || canManageMaintenance ? (
        <SMSCard variant="elevated" style={styles.card}>
          <View>
            <Text
              style={{
                color: theme.colors.primary,
                fontSize: 11,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Quick Operations
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
              }}
            >
              Register rooms, chairs, equipment, availability blocks, or
              maintenance logs.
            </Text>
          </View>

          <View style={styles.actionsWrap}>
            {canCreateResource ? (
              <>
                <SMSButton
                  testID="overview-add-resource-btn"
                  title="Add Resource"
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
                  onPress={onOpenCreateResource}
                />
                <SMSButton
                  testID="overview-bulk-add-btn"
                  title="Bulk Add"
                  variant="outline"
                  size="sm"
                  leftIcon={<CopyPlus size={14} color={theme.colors.primary} />}
                  onPress={onOpenBulkCreate}
                />
                <SMSButton
                  testID="overview-block-time-btn"
                  title="Block Time"
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    <CalendarOff size={14} color={theme.colors.primary} />
                  }
                  onPress={onOpenCreateBlock}
                />
              </>
            ) : null}
            {canManageMaintenance ? (
              <SMSButton
                testID="overview-log-maint-btn"
                title="Log Maintenance"
                variant="secondary"
                size="sm"
                leftIcon={<Wrench size={14} color={theme.colors.primary} />}
                onPress={onOpenCreateMaintenance}
              />
            ) : null}
          </View>
        </SMSCard>
      ) : null}

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <View style={styles.kpiHead}>
            <Armchair size={16} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
              Total Resources
            </Text>
          </View>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' }}>
            {kpis.totalResources}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.kpiCard}>
          <View style={styles.kpiHead}>
            <CheckCircle2 size={16} color={theme.colors.success} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
              Active & Bookable
            </Text>
          </View>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' }}>
            {kpis.activeResources}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.kpiCard}>
          <View style={styles.kpiHead}>
            <Wrench size={16} color={theme.colors.warning} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
              Under Maint.
            </Text>
          </View>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' }}>
            {kpis.underMaintenanceResources}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.kpiCard}>
          <View style={styles.kpiHead}>
            <ShieldAlert size={16} color={theme.colors.danger} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
              Blocked Today
            </Text>
          </View>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '800' }}>
            {kpis.blockedTodayCount}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.kpiCard}>
          <View style={styles.kpiHead}>
            <Layers size={16} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
              Resource Types
            </Text>
          </View>
          <Text style={{ color: theme.colors.textPrimary, fontSize: 20, fontWeight: '800' }}>
            {kpis.activeResourceTypes}{' '}
            <Text style={{ fontSize: 11, color: theme.colors.textMuted, fontWeight: '500' }}>
              / {kpis.totalResourceTypes}
            </Text>
          </Text>
        </SMSCard>

        {canManageMaintenance ? (
          <SMSCard
            testID="overview-maint-spend-card"
            variant="outlined"
            style={styles.kpiCard}
          >
            <View style={styles.kpiHead}>
              <DollarSign size={16} color={theme.colors.info} />
              <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' }}>
                Maint. Spend
              </Text>
            </View>
            <Text style={{ color: theme.colors.textPrimary, fontSize: 20, fontWeight: '800', fontFamily: 'monospace' }}>
              {Number(kpis.totalMaintenanceSpend || 0).toLocaleString(
                undefined,
                { minimumFractionDigits: 2, maximumFractionDigits: 2 },
              )}
            </Text>
          </SMSCard>
        ) : null}
      </View>

      {/* Distribution by Type */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.flex1}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: theme.typography.fontSizes.sm, fontWeight: '700' }}>
              Resources by Type
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Physical inventory breakdown across authorized scope
            </Text>
          </View>
          <SMSButton
            title="View All"
            variant="ghost"
            size="sm"
            onPress={() => onNavigateTab('instances')}
          />
        </View>

        {distribution.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12, paddingVertical: 8 }}>
            No physical resources registered yet.
          </Text>
        ) : (
          <View style={styles.distList}>
            {distribution.map((item) => {
              const pct = Math.max(8, Math.round((item.count / maxDist) * 100));
              return (
                <View key={item.resourceTypeId} style={styles.distItem}>
                  <View style={styles.distTop}>
                    <View style={styles.distLabelRow}>
                      <ResourceIcon
                        iconKey={item.iconKey}
                        category={item.category}
                        size={15}
                        color={theme.colors.primary}
                      />
                      <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '600' }}>
                        {item.name}
                      </Text>
                    </View>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700', fontFamily: 'monospace' }}>
                      {item.count}
                    </Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: theme.colors.surface }]}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${pct}%`, backgroundColor: theme.colors.primary },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SMSCard>

      {/* Upcoming Blocks */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.sectionHead}>
          <View style={styles.flex1}>
            <Text style={{ color: theme.colors.textPrimary, fontSize: theme.typography.fontSizes.sm, fontWeight: '700' }}>
              Upcoming Resource Blocks
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Scheduled holds & recurring unavailability
            </Text>
          </View>
          <SMSButton
            title="Open Calendar"
            variant="ghost"
            size="sm"
            onPress={() => onNavigateTab('availability')}
          />
        </View>

        {!overview?.upcomingBlocks?.length ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12, paddingVertical: 8 }}>
            No upcoming resource blocks scheduled.
          </Text>
        ) : (
          <View style={styles.listStack}>
            {overview.upcomingBlocks.map((b) => {
              const rm =
                BLOCK_REASON_META[b.reasonCategory] || BLOCK_REASON_META.other;
              return (
                <View
                  key={b.id}
                  style={[
                    styles.itemRow,
                    {
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.flex1}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                      {b.resource?.label || 'Resource'}{' '}
                      <Text style={{ fontWeight: '400', color: theme.colors.textMuted }}>
                        • {b.resource?.branch?.name || ''}
                      </Text>
                    </Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 11, fontFamily: 'monospace', marginTop: 2 }}>
                      {formatDateNice(b.blockDate)} • {formatTime12(b.startTime)} –{' '}
                      {formatTime12(b.endTime)}
                    </Text>
                  </View>
                  <View style={styles.rowBadges}>
                    {b.isOngoing ? (
                      <SMSBadge
                        label="Ongoing — no end date set."
                        variant="warning"
                        size="sm"
                      />
                    ) : null}
                    <SMSBadge label={rm.label} variant={rm.variant} size="sm" />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </SMSCard>

      {/* Recent Maintenance */}
      {canManageMaintenance ? (
        <SMSCard
          testID="overview-recent-maintenance-card"
          variant="elevated"
          style={styles.card}
        >
          <View style={styles.sectionHead}>
            <View style={styles.flex1}>
              <Text style={{ color: theme.colors.textPrimary, fontSize: theme.typography.fontSizes.sm, fontWeight: '700' }}>
                Recent Maintenance Activity
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Latest breakdowns, scheduled servicing, and inspections
              </Text>
            </View>
            <SMSButton
              title="View History"
              variant="ghost"
              size="sm"
              onPress={() => onNavigateTab('maintenance')}
            />
          </View>

          {!overview?.recentMaintenance?.length ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: 12, paddingVertical: 8 }}>
              No maintenance events recorded yet.
            </Text>
          ) : (
            <View style={styles.listStack}>
              {overview.recentMaintenance.map((m) => {
                const sm =
                  MAINTENANCE_STATUS_META[m.status] ||
                  MAINTENANCE_STATUS_META.open;
                return (
                  <View
                    key={m.id}
                    style={[
                      styles.itemRow,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    <View style={styles.flex1}>
                      <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                        {m.resource?.label} — {m.maintenanceType}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 2 }}
                      >
                        {m.reportedIssue || 'No issue notes'}
                      </Text>
                      <Text style={{ color: theme.colors.textSecondary, fontSize: 11, fontFamily: 'monospace', marginTop: 2 }}>
                        Started {formatDateNice(m.startDate)}
                      </Text>
                    </View>
                    <SMSBadge label={sm.label} variant={sm.variant} size="sm" />
                  </View>
                );
              })}
            </View>
          )}
        </SMSCard>
      ) : null}

      {!overview && !loading ? (
        <View style={styles.emptyWrap}>
          <AlertTriangle size={20} color={theme.colors.textMuted} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 14 },
  flex1: { flex: 1 },
  card: { gap: 12 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { flexBasis: '48%', flexGrow: 1, gap: 6 },
  kpiHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  distList: { gap: 10 },
  distItem: { gap: 5 },
  distTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  distLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { height: 7, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
  listStack: { gap: 8 },
  itemRow: {
    padding: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowBadges: { alignItems: 'flex-end', gap: 4 },
  emptyWrap: { alignItems: 'center', padding: 12 },
});
