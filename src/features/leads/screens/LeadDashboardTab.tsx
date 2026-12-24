import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  PhoneOff,
  Settings,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSCard, SMSSwitch } from '@/components/ui';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { normalizeApiError } from '@/lib/api/errors';
import { useLeadDashboard, useLeadMutations } from '../hooks/useLeads';
import type { LeadPermissions, LeadRecord } from '../types';
import {
  formatLeadDateTime,
  getLeadSourceLabel,
  getLostReasonLabel,
} from '../utils/leadConstants';
import { LeadStatusBadge } from '../components/LeadBadges';

export interface LeadDashboardTabProps {
  orgId?: string | null;
  branchId?: string;
  permissions: LeadPermissions;
  onNavigateAllLeads: (presetFilter?: {
    needsReassignment?: boolean;
    status?: string;
  }) => void;
  onNavigateFollowUps: () => void;
  onOpenLead: (lead: LeadRecord) => void;
}

export function LeadDashboardTab({
  orgId,
  branchId,
  permissions,
  onNavigateAllLeads,
  onNavigateFollowUps,
  onOpenLead,
}: LeadDashboardTabProps) {
  const theme = useSmsTheme();
  const { data, isLoading, isError, error, refetch, isRefetching } =
    useLeadDashboard(branchId, orgId);
  const { updateSettings } = useLeadMutations(orgId);

  if (isLoading) {
    return <SMSLoading label="Loading lead insights..." />;
  }

  if (isError || !data) {
    return (
      <SMSErrorState
        title="Unable to load lead dashboard"
        message={normalizeApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  }

  const {
    totalLeads,
    conversionRate,
    needsReassignmentCount,
    needsContactInfoCount,
    leadAutoAssignEnabled,
    byStatus,
    dueFollowUps,
    sourceDistribution,
    lostReasonDistribution,
    recentLeads,
  } = data;

  const kpiCards = [
    {
      label: 'Total Leads',
      value: totalLeads,
      color: theme.colors.primary,
      icon: <Users size={16} color={theme.colors.primary} />,
      onPress: () => onNavigateAllLeads({}),
    },
    {
      label: 'New',
      value: byStatus?.new ?? 0,
      color: theme.colors.info,
      icon: <Users size={16} color={theme.colors.info} />,
      onPress: () => onNavigateAllLeads({ status: 'new' }),
    },
    {
      label: 'Contacted',
      value: byStatus?.contacted ?? 0,
      color: theme.colors.warning,
      icon: <Clock size={16} color={theme.colors.warning} />,
      onPress: () => onNavigateAllLeads({ status: 'contacted' }),
    },
    {
      label: 'Qualified',
      value: byStatus?.qualified ?? 0,
      color: theme.colors.primary,
      icon: <UserCheck size={16} color={theme.colors.primary} />,
      onPress: () => onNavigateAllLeads({ status: 'qualified' }),
    },
    {
      label: 'Converted',
      value: byStatus?.converted ?? 0,
      color: theme.colors.success,
      icon: <CheckCircle2 size={16} color={theme.colors.success} />,
      onPress: () => onNavigateAllLeads({ status: 'converted' }),
    },
    {
      label: 'Lost',
      value: byStatus?.lost ?? 0,
      color: theme.colors.danger,
      icon: <XCircle size={16} color={theme.colors.danger} />,
      onPress: () => onNavigateAllLeads({ status: 'lost' }),
    },
    {
      label: 'Due Follow-ups',
      value: dueFollowUps?.totalDue ?? 0,
      color: theme.colors.warning,
      icon: <Clock size={16} color={theme.colors.warning} />,
      onPress: onNavigateFollowUps,
    },
    {
      label: 'Overdue',
      value: dueFollowUps?.overdue ?? 0,
      color: theme.colors.danger,
      icon: <AlertTriangle size={16} color={theme.colors.danger} />,
      onPress: onNavigateFollowUps,
    },
    {
      label: 'Conversion Rate',
      value: `${conversionRate ?? 0}%`,
      color: theme.colors.goldText,
      icon: <TrendingUp size={16} color={theme.colors.goldText} />,
      onPress: undefined,
    },
  ];

  const totalForBars = Math.max(1, totalLeads);
  const totalLostForBars = Math.max(1, byStatus?.lost ?? 0);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          tintColor={theme.colors.primary}
        />
      }
      testID="lead-dashboard-tab"
    >
      {needsReassignmentCount > 0 ? (
        <SMSCard
          variant="outlined"
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
            },
          ]}
        >
          <View style={styles.alertRow}>
            <AlertTriangle size={18} color={theme.colors.danger} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{
                  color: theme.colors.danger,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {needsReassignmentCount} lead(s) need staff reassignment
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Assigned front desk/staff member is inactive or removed.
              </Text>
            </View>
            <SMSButton
              title="Review"
              size="sm"
              variant="danger"
              onPress={() => onNavigateAllLeads({ needsReassignment: true })}
              testID="lead-dashboard-reassignment-cta"
            />
          </View>
        </SMSCard>
      ) : null}

      {needsContactInfoCount > 0 ? (
        <SMSCard
          variant="outlined"
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
            },
          ]}
        >
          <View style={styles.alertRow}>
            <PhoneOff size={18} color={theme.colors.warning} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                style={{
                  color: theme.colors.warning,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {needsContactInfoCount} lead(s) missing contact details
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                Missing phone or email — update before converting to customer.
              </Text>
            </View>
            <SMSButton
              title="Inspect"
              size="sm"
              variant="outline"
              onPress={() => onNavigateAllLeads({})}
            />
          </View>
        </SMSCard>
      ) : null}

      <View style={styles.kpiGrid}>
        {kpiCards.map((kpi) => (
          <SMSCard
            key={kpi.label}
            variant="elevated"
            onPress={kpi.onPress}
            style={styles.kpiCard}
          >
            <View style={styles.kpiTop}>
              {kpi.icon}
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  fontWeight: '600',
                  flex: 1,
                }}
              >
                {kpi.label}
              </Text>
            </View>
            <Text
              style={{
                color: kpi.color,
                fontSize: 22,
                fontWeight: '800',
              }}
            >
              {kpi.value}
            </Text>
          </SMSCard>
        ))}
      </View>

      <SMSCard variant="elevated" style={{ gap: 10 }}>
        <View style={styles.sectionHead}>
          <Settings size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontWeight: '700',
              fontSize: 14,
              flex: 1,
            }}
          >
            Lead Routing Settings
          </Text>
        </View>
        <SMSSwitch
          label="Round-Robin Front Desk Auto-Assignment"
          description={
            permissions.canManage
              ? 'Automatically assign new unassigned leads to active Front Desk staff at the lead branch.'
              : 'Managed by Owner or Branch Manager (leads.manage required).'
          }
          value={Boolean(leadAutoAssignEnabled)}
          disabled={!permissions.canManage || updateSettings.isPending}
          onValueChange={(next) => {
            void updateSettings.mutateAsync({ leadAutoAssignEnabled: next });
          }}
          testID="lead-auto-assign-switch"
        />
      </SMSCard>

      <SMSCard variant="elevated" style={{ gap: 12 }}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontWeight: '700',
            fontSize: 14,
          }}
        >
          Lead Source Distribution
        </Text>
        {sourceDistribution.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No source statistics recorded yet.
          </Text>
        ) : (
          sourceDistribution.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.count / totalForBars) * 100),
            );
            return (
              <View key={item.source} style={{ gap: 4 }}>
                <View style={styles.barLabelRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {getLeadSourceLabel(item.source)}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    {item.count} ({pct}%)
                  </Text>
                </View>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: theme.colors.cardHover },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${pct}%`,
                        backgroundColor: theme.colors.primary,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </SMSCard>

      <SMSCard variant="elevated" style={{ gap: 12 }}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontWeight: '700',
            fontSize: 14,
          }}
        >
          Lost Reason Breakdown
        </Text>
        {lostReasonDistribution.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No lost leads recorded.
          </Text>
        ) : (
          lostReasonDistribution.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.count / totalLostForBars) * 100),
            );
            return (
              <View key={item.reason} style={{ gap: 4 }}>
                <View style={styles.barLabelRow}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {getLostReasonLabel(item.reason)}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    {item.count} ({pct}%)
                  </Text>
                </View>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: theme.colors.cardHover },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${pct}%`,
                        backgroundColor: theme.colors.danger,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
      </SMSCard>

      <SMSCard variant="elevated" style={{ gap: 10 }}>
        <View style={styles.sectionHead}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontWeight: '700',
              fontSize: 14,
              flex: 1,
            }}
          >
            Recent Leads
          </Text>
          <SMSButton
            title="View All"
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight size={14} color={theme.colors.primary} />}
            onPress={() => onNavigateAllLeads({})}
          />
        </View>
        {recentLeads.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No leads captured yet.
          </Text>
        ) : (
          recentLeads.map((lead) => (
            <SMSCard
              key={lead.id}
              variant="outlined"
              onPress={() => onOpenLead(lead)}
              style={styles.recentRow}
            >
              <View style={{ flex: 1, gap: 3 }}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                  }}
                >
                  {lead.fullName}
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {getLeadSourceLabel(lead.leadSource)} ·{' '}
                  {formatLeadDateTime(lead.createdAt)}
                </Text>
              </View>
              <LeadStatusBadge status={lead.status} />
            </SMSCard>
          ))
        )}
      </SMSCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  alertCard: {
    padding: 12,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.3%',
    padding: 12,
    gap: 6,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  recentRow: {
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
