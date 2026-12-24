import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CalendarPlus,
  Mail,
  MoreVertical,
  Phone,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSCard, SMSIconButton } from '@/components/ui';
import {
  SMSDropdown,
  SMSSearchInput,
  type SMSDropdownOption,
} from '@/components/forms';
import { SMSInfiniteList } from '@/components/layout';
import {
  DEFAULT_LEAD_PAGE_LIMIT,
  useInfiniteMyLeads,
} from '../hooks/useLeads';
import type { LeadPermissions, LeadRecord } from '../types';
import {
  formatLeadDateTime,
  getLeadStatusMeta,
  LEAD_STATUS_ORDER,
} from '../utils/leadConstants';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  LeadStatusBadge,
} from '../components/LeadBadges';

export interface MyLeadsTabProps {
  orgId?: string | null;
  branchId?: string;
  permissions: LeadPermissions;
  onViewLead: (lead: LeadRecord) => void;
  onOpenActions: (lead: LeadRecord) => void;
  onLogFollowUp: (lead: LeadRecord) => void;
}

export function MyLeadsTab({
  orgId,
  branchId,
  permissions,
  onViewLead,
  onOpenActions,
  onLogFollowUp,
}: MyLeadsTabProps) {
  const theme = useSmsTheme();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const myLeadsQuery = useInfiniteMyLeads(
    {
      branchId: branchId || undefined,
      search: search.trim() || undefined,
      status: status || undefined,
      limit: DEFAULT_LEAD_PAGE_LIMIT,
    },
    orgId,
  );

  const items = useMemo(
    () => myLeadsQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [myLeadsQuery.data],
  );
  const totalCount =
    myLeadsQuery.data?.pages?.[0]?.pagination?.totalRecords ??
    myLeadsQuery.data?.pages?.[0]?.total;

  const statusOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'All Assigned Statuses', value: '' },
      ...LEAD_STATUS_ORDER.map((s) => ({
        label: getLeadStatusMeta(s).label,
        value: s,
      })),
    ],
    [],
  );

  return (
    <View style={{ flex: 1 }} testID="lead-my-tab">
      <View
        style={[
          styles.controlsWrap,
          { borderBottomColor: theme.colors.borderSubtle },
        ]}
      >
        <SMSSearchInput
          placeholder="Search my assigned leads..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
          testID="lead-my-search"
        />
        <SMSDropdown
          options={statusOptions}
          value={status}
          onChange={setStatus}
          placeholder="Filter by status"
        />
      </View>

      <SMSInfiniteList<LeadRecord>
        data={items}
        keyExtractor={(item) => item.id}
        isLoading={myLeadsQuery.isLoading}
        isError={myLeadsQuery.isError}
        error={myLeadsQuery.error}
        isRefetching={myLeadsQuery.isRefetching}
        isFetchingNextPage={myLeadsQuery.isFetchingNextPage}
        isFetchNextPageError={myLeadsQuery.isFetchNextPageError}
        hasNextPage={Boolean(myLeadsQuery.hasNextPage)}
        totalCount={totalCount}
        onLoadMore={() => {
          if (myLeadsQuery.hasNextPage && !myLeadsQuery.isFetchingNextPage) {
            void myLeadsQuery.fetchNextPage();
          }
        }}
        onRefresh={() => void myLeadsQuery.refetch()}
        onRetryNextPage={() => void myLeadsQuery.fetchNextPage()}
        emptyTitle="No leads assigned to you"
        emptyDescription="Assigned leads matching your current search and status filters will appear here."
        renderItem={({ item: lead }) => {
          const isTerminal =
            lead.status === 'converted' || lead.status === 'lost';
          return (
            <SMSCard
              variant="elevated"
              onPress={() => onViewLead(lead)}
              style={styles.card}
              testID={`my-lead-card-${lead.id}`}
            >
              <View style={styles.cardTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.nameRow}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 15,
                        flexShrink: 1,
                      }}
                    >
                      {lead.fullName}
                    </Text>
                    <LeadStatusBadge status={lead.status} />
                  </View>
                  <LeadSourceBadge
                    source={lead.leadSource}
                    detail={lead.sourceDetail}
                  />
                </View>
                <SMSIconButton
                  icon={
                    <MoreVertical
                      size={18}
                      color={theme.colors.textSecondary}
                    />
                  }
                  accessibilityLabel={`Actions for ${lead.fullName}`}
                  variant="ghost"
                  size="sm"
                  onPress={() => onOpenActions(lead)}
                />
              </View>

              <LeadAttentionBadges lead={lead} />

              <View style={styles.metaRow}>
                {lead.phoneNumber ? (
                  <View style={styles.metaItem}>
                    <Phone size={12} color={theme.colors.textMuted} />
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {lead.phoneCountryCode ? `${lead.phoneCountryCode} ` : ''}
                      {lead.phoneNumber}
                    </Text>
                  </View>
                ) : null}
                {lead.email ? (
                  <View style={styles.metaItem}>
                    <Mail size={12} color={theme.colors.textMuted} />
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                      }}
                    >
                      {lead.email}
                    </Text>
                  </View>
                ) : null}
                {lead.interestedService?.name ? (
                  <View style={styles.metaItem}>
                    <Sparkles size={12} color={theme.colors.primary} />
                    <Text
                      style={{
                        color: theme.colors.primary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {lead.interestedService.name}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View
                style={[
                  styles.footerRow,
                  { borderTopColor: theme.colors.borderSubtle },
                ]}
              >
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {lead.nextFollowUpAt
                    ? `Next follow-up: ${formatLeadDateTime(lead.nextFollowUpAt)}`
                    : `Captured ${formatLeadDateTime(lead.createdAt)}`}
                </Text>
                {permissions.canFollowUp && !isTerminal ? (
                  <SMSButton
                    title="Follow-up"
                    size="sm"
                    variant="outline"
                    leftIcon={
                      <CalendarPlus size={14} color={theme.colors.primary} />
                    }
                    onPress={() => onLogFollowUp(lead)}
                  />
                ) : null}
              </View>
            </SMSCard>
          );
        }}
      />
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
  card: {
    gap: 8,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
