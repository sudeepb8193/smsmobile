import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowUpDown,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { LeaveRequestRecord } from '../types';
import { formatShortDate, getStaffDisplayName } from '../utils';

export interface ApprovalQueueTabProps {
  pendingRequests: LeaveRequestRecord[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  sortBy: string;
  sortOrder: string;
  onSortChange: (field: string, order: string) => void;
  onReviewRequest: (req: LeaveRequestRecord) => void;
}

export function ApprovalQueueTab({
  pendingRequests,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  searchTerm,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortChange,
  onReviewRequest,
}: ApprovalQueueTabProps) {
  const theme = useSmsTheme();

  return (
    <View testID="approval-queue-tab" style={styles.container}>
      <SMSCard style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.titleRow}>
            <Clock size={15} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 15,
                fontWeight: '700',
              }}
            >
              Pending Approvals Queue
            </Text>
          </View>
          <SMSBadge
            label={`${totalCount || pendingRequests.length} Pending`}
            variant="warning"
            size="sm"
          />
        </View>

        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Review staff applications, assess coverage, and verify medical docs.
        </Text>

        <SMSSearchInput
          testID="approvals-search-input"
          placeholder="Search staff..."
          value={searchTerm}
          onChangeText={onSearchChange}
        />

        <SMSButton
          testID="approvals-sort-btn"
          title={sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
          variant="outline"
          size="sm"
          leftIcon={<ArrowUpDown size={14} color={theme.colors.primary} />}
          onPress={() =>
            onSortChange(
              sortBy || 'appliedAt',
              sortOrder === 'asc' ? 'desc' : 'asc',
            )
          }
        />
      </SMSCard>

      {isLoading && pendingRequests.length === 0 ? (
        <SMSLoading label="Loading pending approval queue..." />
      ) : pendingRequests.length > 0 ? (
        <View style={styles.list}>
          {pendingRequests.map((req) => {
            const staffName = getStaffDisplayName(req.staff);
            const balance = req.balanceMetrics ?? null;
            const availableDays = balance
              ? Number(balance.availableBalance ?? balance.availableDays ?? 0)
              : null;
            const requestedDays = Number(
              req.totalDays ?? req.durationDays ?? 0,
            );
            const isShortfall =
              availableDays !== null && requestedDays > availableDays;

            return (
              <SMSCard
                key={req.id}
                testID={`approval-card-${req.id}`}
                style={styles.card}
              >
                <View style={styles.topRow}>
                  <SMSAvatar
                    name={staffName}
                    uri={req.staff?.profilePhotoUrl}
                    size="sm"
                  />
                  <View style={styles.identity}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 14,
                        fontWeight: '700',
                      }}
                    >
                      {staffName}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {req.staff?.employeeCode || 'N/A'} •{' '}
                      {req.branch?.name ||
                        req.staff?.homeBranch?.name ||
                        'Branch'}
                    </Text>
                  </View>
                  <SMSBadge
                    label={`${req.leaveType?.name || 'Leave'} (${req.leaveType?.code || 'LV'})`}
                    variant="primary"
                    size="sm"
                  />
                </View>

                <View style={styles.metaLine}>
                  <View style={styles.metaItem}>
                    <Calendar size={12} color={theme.colors.primary} />
                    <Text
                      style={{ color: theme.colors.textSecondary, fontSize: 12 }}
                    >
                      {formatShortDate(req.startDate)} —{' '}
                      {formatShortDate(req.endDate)}
                    </Text>
                  </View>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {requestedDays} working day(s)
                  </Text>
                </View>

                {req.reason ? (
                  <View
                    style={[
                      styles.reasonBox,
                      {
                        backgroundColor: theme.colors.cardHover,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                        fontStyle: 'italic',
                      }}
                    >
                      &quot;{req.reason}&quot;
                    </Text>
                  </View>
                ) : null}

                {req.supportingDocumentUrl ? (
                  <Pressable
                    onPress={() => {
                      if (req.supportingDocumentUrl) {
                        void Linking.openURL(req.supportingDocumentUrl);
                      }
                    }}
                    style={styles.docLink}
                  >
                    <FileText size={13} color={theme.colors.success} />
                    <Text
                      style={{
                        color: theme.colors.success,
                        fontSize: 11,
                        fontWeight: '700',
                        textDecorationLine: 'underline',
                      }}
                    >
                      View Uploaded Document
                    </Text>
                    <ExternalLink size={11} color={theme.colors.success} />
                  </Pressable>
                ) : null}

                <View style={styles.bottomRow}>
                  {availableDays !== null ? (
                    <View>
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 10 }}
                      >
                        Balance Available
                      </Text>
                      <Text
                        style={{
                          color: isShortfall
                            ? theme.colors.warning
                            : theme.colors.success,
                          fontSize: 13,
                          fontWeight: '800',
                        }}
                      >
                        {availableDays} days
                        {isShortfall
                          ? ` (Short ${requestedDays - availableDays}d)`
                          : ''}
                      </Text>
                    </View>
                  ) : (
                    <View />
                  )}

                  <SMSButton
                    testID={`approval-review-btn-${req.id}`}
                    title="Review Application"
                    variant="primary"
                    size="sm"
                    onPress={() => onReviewRequest(req)}
                  />
                </View>
              </SMSCard>
            );
          })}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="approvals-load-more-btn"
              title={
                isFetchingNextPage ? 'Loading more...' : 'Load More Approvals'
              }
              variant="outline"
              loading={isFetchingNextPage}
              onPress={onLoadMore}
              fullWidth
            />
          ) : null}
        </View>
      ) : (
        <SMSEmptyState
          title="No Pending Approvals"
          description="All staff leave applications have been reviewed. Good job!"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerCard: { gap: 8 },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { gap: 10 },
  card: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  identity: { flex: 1, gap: 2 },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reasonBox: { borderWidth: 1, padding: 10 },
  docLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
