import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MoreVertical, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  type SMSBadgeVariant,
} from '@/components/ui';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { normalizeApiError } from '@/lib/api/errors';
import type {
  LeadKanbanColumn,
  LeadKanbanResponse,
  LeadPermissions,
  LeadRecord,
  LeadStatus,
} from '../types';
import {
  formatLeadDateTime,
  getLeadStatusMeta,
  LEAD_STATUS_ORDER,
} from '../utils/leadConstants';
import {
  LeadAttentionBadges,
  LeadSourceBadge,
  StaffAssigneeAvatar,
} from './LeadBadges';

export interface LeadKanbanBoardProps {
  kanban?: LeadKanbanResponse;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  permissions: LeadPermissions;
  onViewLead: (lead: LeadRecord) => void;
  onOpenActions: (lead: LeadRecord) => void;
  onMoveStage: (lead: LeadRecord, toStatus: string) => void;
}

export function LeadKanbanBoard({
  kanban,
  isLoading,
  isError,
  error,
  onRetry,
  permissions,
  onViewLead,
  onOpenActions,
  onMoveStage,
}: LeadKanbanBoardProps) {
  const theme = useSmsTheme();

  if (isLoading) {
    return <SMSLoading label="Loading Kanban pipeline..." />;
  }

  if (isError) {
    return (
      <SMSErrorState
        title="Unable to load pipeline"
        message={normalizeApiError(error).message}
        onRetry={onRetry}
      />
    );
  }

  const columnMap: Partial<Record<LeadStatus, LeadKanbanColumn>> =
    kanban?.columns ?? {};

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.boardScroll}
      testID="lead-kanban-board"
    >
      {LEAD_STATUS_ORDER.map((status) => {
        const column = columnMap[status] ?? { totalCount: 0, items: [] };
        const items = column.items ?? [];
        const meta = getLeadStatusMeta(status);
        return (
          <View
            key={status}
            style={[
              styles.column,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View
              style={[
                styles.columnHeader,
                { borderBottomColor: theme.colors.borderSubtle },
              ]}
            >
              <SMSBadge
                label={meta.label}
                variant={meta.variant as SMSBadgeVariant}
                size="sm"
                showDot
              />
              <View
                style={[
                  styles.countPill,
                  { backgroundColor: theme.colors.cardHover },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.textSecondary,
                    fontSize: 11,
                    fontWeight: '700',
                  }}
                >
                  {column.totalCount ?? items.length}
                </Text>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.columnList}
            >
              {items.length === 0 ? (
                <SMSEmptyState
                  title={`No ${meta.label} leads`}
                  description="Move leads here or adjust filters."
                />
              ) : (
                items.map((lead) => {
                  const quickNext =
                    lead.status === 'new'
                      ? 'contacted'
                      : lead.status === 'contacted'
                        ? 'qualified'
                        : null;
                  return (
                    <SMSCard
                      key={lead.id}
                      variant="elevated"
                      onPress={() => onViewLead(lead)}
                      style={styles.kanbanCard}
                    >
                      <View style={styles.cardTop}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            numberOfLines={1}
                            style={{
                              color: theme.colors.textPrimary,
                              fontWeight: '700',
                              fontSize: 14,
                            }}
                          >
                            {lead.fullName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 11,
                            }}
                          >
                            {lead.phoneNumber ||
                              lead.email ||
                              'No contact info'}
                          </Text>
                        </View>
                        <SMSIconButton
                          icon={
                            <MoreVertical
                              size={16}
                              color={theme.colors.textSecondary}
                            />
                          }
                          accessibilityLabel={`Actions for ${lead.fullName}`}
                          variant="ghost"
                          size="sm"
                          onPress={() => onOpenActions(lead)}
                        />
                      </View>

                      <View style={styles.badgesRow}>
                        <LeadSourceBadge
                          source={lead.leadSource}
                          detail={lead.sourceDetail}
                        />
                        <LeadAttentionBadges lead={lead} />
                      </View>

                      {lead.interestedService?.name ? (
                        <View style={styles.serviceRow}>
                          <Sparkles size={12} color={theme.colors.primary} />
                          <Text
                            numberOfLines={1}
                            style={{
                              color: theme.colors.primary,
                              fontSize: 11,
                              fontWeight: '600',
                            }}
                          >
                            {lead.interestedService.name}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.cardMeta}>
                        <StaffAssigneeAvatar
                          staff={lead.activeAssignment?.staff}
                          isCrossBranch={lead.activeAssignment?.isCrossBranch}
                          size="xs"
                        />
                        {lead.nextFollowUpAt ? (
                          <Text
                            style={{
                              color: theme.colors.textMuted,
                              fontSize: 10,
                            }}
                          >
                            Next: {formatLeadDateTime(lead.nextFollowUpAt)}
                          </Text>
                        ) : null}
                      </View>

                      {permissions.canUpdate && quickNext ? (
                        <SMSButton
                          title={
                            quickNext === 'contacted'
                              ? 'Move → Contacted'
                              : 'Move → Qualified'
                          }
                          size="sm"
                          variant="outline"
                          onPress={() => onMoveStage(lead, quickNext)}
                        />
                      ) : null}
                    </SMSCard>
                  );
                })
              )}
            </ScrollView>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  boardScroll: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  column: {
    width: 280,
    borderWidth: 1,
    padding: 10,
    gap: 10,
    maxHeight: '100%',
  },
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  countPill: {
    minWidth: 26,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  columnList: {
    gap: 10,
    paddingBottom: 12,
  },
  kanbanCard: {
    padding: 12,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  badgesRow: {
    gap: 6,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cardMeta: {
    gap: 4,
  },
});
