import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import type { LeaveRequestRecord, LeaveTypeRecord } from '../types';
import {
  formatShortDate,
  getLeaveStatusMeta,
  getStaffDisplayName,
} from '../utils';

export interface LeaveRequestsTabProps {
  requests: LeaveRequestRecord[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  leaveTypeFilter: string;
  onLeaveTypeChange: (val: string) => void;
  sortBy: string;
  sortOrder: string;
  onSortChange: (field: string, order: string) => void;
  leaveTypes: LeaveTypeRecord[];
  onOpenApplyModal: () => void;
  onReviewRequest: (req: LeaveRequestRecord) => void;
  onCancelRequest: (args: { id: string; reason?: string }) => Promise<unknown>;
  isCancelling?: boolean;
  canApprove?: boolean;
  canManage?: boolean;
}

export function LeaveRequestsTab({
  requests,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusChange,
  leaveTypeFilter,
  onLeaveTypeChange,
  sortBy,
  sortOrder,
  onSortChange,
  leaveTypes,
  onOpenApplyModal,
  onReviewRequest,
  onCancelRequest,
  isCancelling = false,
  canApprove = false,
  canManage = false,
}: LeaveRequestsTabProps) {
  const theme = useSmsTheme();
  const [cancellingRequestId, setCancellingRequestId] = useState<string | null>(
    null,
  );

  const handleConfirmCancel = async () => {
    if (!cancellingRequestId) return;
    try {
      await onCancelRequest({
        id: cancellingRequestId,
        reason: 'Cancelled by administrator',
      });
    } finally {
      setCancellingRequestId(null);
    }
  };

  return (
    <View testID="leave-requests-tab" style={styles.container}>
      <SMSCard style={styles.filterCard}>
        <SMSSearchInput
          testID="requests-search-input"
          placeholder="Search employee or code..."
          value={searchTerm}
          onChangeText={onSearchChange}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSDropdown
              testID="requests-status-filter"
              label="Status"
              value={statusFilter}
              onChange={onStatusChange}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'pending', label: 'Pending Review' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          </View>
          <View style={styles.half}>
            <SMSDropdown
              testID="requests-type-filter"
              label="Leave Type"
              value={leaveTypeFilter}
              onChange={onLeaveTypeChange}
              options={[
                { value: '', label: 'All Leave Types' },
                ...leaveTypes.map((lt) => ({
                  value: lt.id,
                  label: `${lt.name} (${lt.code})`,
                })),
              ]}
            />
          </View>
        </View>

        <SMSDropdown
          testID="requests-sort-select"
          label="Sort Order"
          value={`${sortBy}:${sortOrder}`}
          onChange={(val) => {
            const [field, order] = val.split(':');
            if (field && order) onSortChange(field, order);
          }}
          options={[
            { value: 'appliedAt:desc', label: 'Applied Date (Newest)' },
            { value: 'appliedAt:asc', label: 'Applied Date (Oldest)' },
            { value: 'startDate:desc', label: 'Leave Start (Latest)' },
            { value: 'startDate:asc', label: 'Leave Start (Earliest)' },
            { value: 'totalDays:desc', label: 'Duration (Longest)' },
            { value: 'staffName:asc', label: 'Employee Name (A-Z)' },
          ]}
        />

        <View style={styles.controlsBottom}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Showing {requests.length} of {totalCount} requests
          </Text>
          {canManage ? (
            <SMSButton
              testID="requests-apply-staff-btn"
              title="Apply for Staff"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color="#FFFFFF" />}
              onPress={onOpenApplyModal}
            />
          ) : null}
        </View>
      </SMSCard>

      {isLoading && requests.length === 0 ? (
        <SMSLoading label="Loading leave requests..." />
      ) : requests.length > 0 ? (
        <View style={styles.list}>
          {requests.map((req) => {
            const staffName = getStaffDisplayName(req.staff);
            const statusMeta = getLeaveStatusMeta(req.status);

            return (
              <SMSCard
                key={req.id}
                testID={`leave-request-card-${req.id}`}
                style={styles.card}
              >
                <View style={styles.cardTop}>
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
                        req.staff?.branch?.name ||
                        'All Branches'}
                    </Text>
                  </View>
                  <SMSBadge
                    label={statusMeta.label}
                    variant={statusMeta.variant}
                    size="sm"
                  />
                </View>

                <View
                  style={[
                    styles.metaBox,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {req.leaveType?.name || 'Leave'} (
                    {req.leaveType?.isPaid ? 'Paid' : 'Unpaid'}) •{' '}
                    {Number(req.totalDays ?? req.durationDays ?? 0)}d
                  </Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    {formatShortDate(req.startDate)} —{' '}
                    {formatShortDate(req.endDate)}
                    {req.isHalfDay ? ' (Half Day)' : ''}
                  </Text>
                </View>

                {req.reason ? (
                  <Text
                    numberOfLines={2}
                    style={{ color: theme.colors.textMuted, fontSize: 12 }}
                  >
                    {req.reason}
                  </Text>
                ) : null}

                <View style={styles.actionsRow}>
                  {canApprove && req.status === 'pending' ? (
                    <SMSButton
                      testID={`request-review-btn-${req.id}`}
                      title="Review"
                      variant="primary"
                      size="sm"
                      onPress={() => onReviewRequest(req)}
                    />
                  ) : null}

                  {(canManage || canApprove) &&
                  (req.status === 'approved' || req.status === 'pending') ? (
                    <SMSButton
                      testID={`request-cancel-btn-${req.id}`}
                      title="Cancel"
                      variant="outline"
                      size="sm"
                      onPress={() => setCancellingRequestId(req.id)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="requests-load-more-btn"
              title={
                isFetchingNextPage ? 'Loading more...' : 'Load More Requests'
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
          title="No Leave Applications Found"
          description="No leave requests match your search or filter criteria."
        />
      )}

      <SMSConfirmationDialog
        visible={Boolean(cancellingRequestId)}
        onCancel={() => setCancellingRequestId(null)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel Employee Leave Request?"
        message="Are you sure you want to administratively cancel this leave request? Any deducted leave balance will be restored."
        confirmLabel="Yes, Cancel Request"
        cancelLabel="Keep Request"
        destructive
        loading={isCancelling}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  filterCard: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  controlsBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  list: { gap: 10 },
  card: { gap: 8 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  identity: { flex: 1, gap: 2 },
  metaBox: { borderWidth: 1, padding: 10, gap: 2 },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
