import { useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CalendarPlus, Clock, Eye, Phone } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSCard, SMSSwitch, SMSTabs } from '@/components/ui';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { normalizeApiError } from '@/lib/api/errors';
import { useDueFollowUps } from '../hooks/useLeads';
import type {
  DueBucket,
  DueFollowUpItem,
  LeadPermissions,
  LeadRecord,
} from '../types';
import { formatLeadDateTime } from '../utils/leadConstants';
import {
  LeadSourceBadge,
  LeadStatusBadge,
  StaffAssigneeAvatar,
} from '../components/LeadBadges';

export interface DueFollowUpsTabProps {
  orgId?: string | null;
  branchId?: string;
  permissions: LeadPermissions;
  onViewLead: (lead: LeadRecord) => void;
  onLogFollowUp: (lead: LeadRecord) => void;
}

function itemToLeadRef(item: DueFollowUpItem): LeadRecord {
  return {
    id: item.leadId,
    fullName: item.fullName,
    phoneCountryCode: item.phoneCountryCode,
    phoneNumber: item.phoneNumber,
    email: item.email,
    status: item.status,
    leadSource: item.leadSource,
    branchId: item.branch?.id ?? null,
    branch: item.branch ?? null,
    nextFollowUpAt: item.scheduledAt,
  };
}

export function DueFollowUpsTab({
  orgId,
  branchId,
  permissions,
  onViewLead,
  onLogFollowUp,
}: DueFollowUpsTabProps) {
  const theme = useSmsTheme();
  const [bucket, setBucket] = useState<DueBucket>('overdue');
  const [myLeadsOnly, setMyLeadsOnly] = useState(false);

  const { data, isLoading, isError, error, refetch, isRefetching } =
    useDueFollowUps(
      {
        bucket,
        branchId: branchId || undefined,
        myLeads: myLeadsOnly ? 'true' : 'false',
        limit: 50,
      },
      orgId,
    );

  const counts = data?.counts ?? {
    overdue: 0,
    due_today: 0,
    upcoming: 0,
    unscheduled: 0,
  };
  const items: DueFollowUpItem[] = data?.[bucket] ?? [];

  const getUrgencyBorderColor = () => {
    switch (bucket) {
      case 'overdue':
        return theme.colors.danger;
      case 'due_today':
        return theme.colors.warning;
      case 'upcoming':
        return theme.colors.info;
      default:
        return theme.colors.border;
    }
  };

  const tabItems = [
    { key: 'overdue' as const, label: 'Overdue', badgeCount: counts.overdue },
    { key: 'due_today' as const, label: 'Today', badgeCount: counts.due_today },
    { key: 'upcoming' as const, label: 'Upcoming', badgeCount: counts.upcoming },
    {
      key: 'unscheduled' as const,
      label: 'Unscheduled',
      badgeCount: counts.unscheduled,
    },
  ];

  return (
    <View style={{ flex: 1 }} testID="lead-followups-tab">
      <View
        style={[
          styles.controlsWrap,
          { borderBottomColor: theme.colors.borderSubtle },
        ]}
      >
        <SMSTabs<DueBucket>
          scrollable
          items={tabItems}
          activeKey={bucket}
          onChange={setBucket}
        />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <SMSSwitch
              label="My Leads Only"
              value={myLeadsOnly}
              onValueChange={setMyLeadsOnly}
              testID="lead-followups-my-only"
            />
          </View>
          {data?.timezone ? (
            <View style={styles.tzWrap}>
              <Clock size={12} color={theme.colors.textMuted} />
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                {data.timezone}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <SMSLoading label="Loading follow-up queue..." />
      ) : isError ? (
        <SMSErrorState
          title="Unable to load follow-up queue"
          message={normalizeApiError(error).message}
          onRetry={() => void refetch()}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.leadId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <SMSEmptyState
              title="No follow-ups in this bucket"
              description="Leads scheduled for this follow-up window will appear here."
            />
          }
          renderItem={({ item }) => {
            const leadRef = itemToLeadRef(item);
            return (
              <SMSCard
                variant="elevated"
                onPress={() => onViewLead(leadRef)}
                style={[
                  styles.card,
                  {
                    borderLeftWidth: 4,
                    borderLeftColor: getUrgencyBorderColor(),
                  },
                ]}
                testID={`followup-card-${item.leadId}`}
              >
                <View style={styles.nameRow}>
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 15,
                      flex: 1,
                    }}
                  >
                    {item.fullName}
                  </Text>
                  <LeadStatusBadge status={item.status} />
                </View>

                <View style={styles.metaWrap}>
                  <LeadSourceBadge source={item.leadSource} />
                  {item.phoneNumber ? (
                    <View style={styles.metaChip}>
                      <Phone size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: 12,
                        }}
                      >
                        {item.phoneCountryCode
                          ? `${item.phoneCountryCode} `
                          : ''}
                        {item.phoneNumber}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.scheduleInfo}>
                  <StaffAssigneeAvatar staff={item.assignedStaff} />
                  <Text
                    style={{
                      color:
                        bucket === 'overdue'
                          ? theme.colors.danger
                          : theme.colors.textMuted,
                      fontSize: 11,
                      fontWeight: bucket === 'overdue' ? '700' : '500',
                    }}
                  >
                    {item.scheduledAt
                      ? formatLeadDateTime(item.scheduledAt, data?.timezone)
                      : 'Not scheduled'}
                  </Text>
                </View>

                <View style={styles.actionsRow}>
                  <SMSButton
                    title="View"
                    size="sm"
                    variant="outline"
                    leftIcon={
                      <Eye size={14} color={theme.colors.textPrimary} />
                    }
                    onPress={() => onViewLead(leadRef)}
                    style={{ flex: 1 }}
                  />
                  {permissions.canFollowUp ? (
                    <SMSButton
                      title="Log Follow-up"
                      size="sm"
                      leftIcon={<CalendarPlus size={14} color="#FFFFFF" />}
                      onPress={() => onLogFollowUp(leadRef)}
                      style={{ flex: 1.5 }}
                      testID={`followup-log-btn-${item.leadId}`}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  controlsWrap: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tzWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  card: {
    padding: 14,
    gap: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scheduleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
});
