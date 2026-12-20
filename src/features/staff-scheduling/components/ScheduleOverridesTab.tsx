import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import { ScheduleOverrideModal } from './modals/ScheduleOverrideModal';
import { ShiftSwapModal } from './modals/ShiftSwapModal';
import type {
  CreateScheduleOverridePayload,
  CreateShiftSwapPayload,
  ReviewOverridePayload,
  ScheduleOverrideRecord,
  ScheduleOverrideType,
  SchedulingStaffRef,
} from '../types';
import { formatDateShort } from '../utils';

const OVERRIDE_TYPE_LABELS: Record<ScheduleOverrideType, string> = {
  early_leave: 'Early Leave',
  late_arrival: 'Late Arrival',
  extra_shift: 'Extra Shift',
  shift_change: 'Shift Change',
  day_off: 'Day Off',
};

export interface ScheduleOverridesTabProps {
  overrides: ScheduleOverrideRecord[];
  staffList: SchedulingStaffRef[];
  branchId?: string;
  loading?: boolean;
  onCreateOverride: (payload: CreateScheduleOverridePayload) => Promise<void>;
  onCreateSwap: (payload: CreateShiftSwapPayload) => Promise<void>;
  onReview: (
    overrideId: string,
    payload: ReviewOverridePayload,
  ) => Promise<void>;
  onCancel: (overrideId: string) => Promise<void>;
}

export function ScheduleOverridesTab({
  overrides,
  staffList,
  branchId,
  loading = false,
  onCreateOverride,
  onCreateSwap,
  onReview,
  onCancel,
}: ScheduleOverridesTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId ?? null);

  const canCreate = can('staff_schedule.create');
  const canSwap = can('staff_schedule.manage');
  const canApprove = can('staff_schedule.approve');
  const canDelete = can('staff_schedule.delete');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [monthCursor, setMonthCursor] = useState(() => new Date());

  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] =
    useState<ScheduleOverrideRecord | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const monthDisplay = monthCursor.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  const navigateMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const next = new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      return next;
    });
  };

  const filteredOverrides = overrides.filter((item) => {
    if (statusFilter !== 'all' && item.approvalStatus !== statusFilter) {
      return false;
    }
    if (typeFilter !== 'all' && item.overrideType !== typeFilter) return false;
    if (staffFilter !== 'all' && item.staffId !== staffFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        Boolean(item.staff?.fullName.toLowerCase().includes(q)) ||
        item.reason.toLowerCase().includes(q) ||
        item.overrideDate.includes(q)
      );
    }
    return true;
  });

  if (loading && overrides.length === 0) {
    return <SMSLoading label="Loading schedule overrides..." />;
  }

  return (
    <View testID="overrides-tab" style={styles.container}>
      <SMSCard style={styles.filterCard}>
        <SMSSearchInput
          testID="overrides-search-input"
          placeholder="Search employee, reason, or date..."
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.filterRow}>
          <View style={styles.half}>
            <SMSDropdown
              label="Type"
              options={[
                { value: 'all', label: 'All Types' },
                { value: 'extra_shift', label: 'Extra Shift' },
                { value: 'shift_change', label: 'Shift Change' },
                { value: 'early_leave', label: 'Early Leave' },
                { value: 'late_arrival', label: 'Late Arrival' },
                { value: 'day_off', label: 'Day Off' },
              ]}
              value={typeFilter}
              onChange={setTypeFilter}
            />
          </View>
          <View style={styles.half}>
            <SMSDropdown
              label="Status"
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'approved', label: 'Approved' },
                { value: 'pending', label: 'Pending' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </View>
        </View>

        <SMSDropdown
          label="Employee"
          options={[
            { value: 'all', label: 'All Staff' },
            ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
          ]}
          value={staffFilter}
          onChange={setStaffFilter}
        />

        <View style={styles.bottomControls}>
          <View style={styles.monthNav}>
            <Pressable
              onPress={() => navigateMonth(-1)}
              style={[styles.monthBtn, { borderColor: theme.colors.border }]}
            >
              <ChevronLeft size={14} color={theme.colors.textPrimary} />
            </Pressable>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {monthDisplay}
            </Text>
            <Pressable
              onPress={() => navigateMonth(1)}
              style={[styles.monthBtn, { borderColor: theme.colors.border }]}
            >
              <ChevronRight size={14} color={theme.colors.textPrimary} />
            </Pressable>
          </View>

          {canSwap && staffList.length > 1 ? (
            <SMSButton
              testID="open-shift-swap-btn"
              title="Shift Swap"
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeftRight size={13} color={theme.colors.primary} />}
              onPress={() => setSwapModalOpen(true)}
            />
          ) : null}
        </View>
      </SMSCard>

      {filteredOverrides.length === 0 ? (
        <SMSEmptyState
          icon={<Calendar size={28} color={theme.colors.primary} />}
          title="No Schedule Overrides"
          description="No one-off schedule exceptions or extra shifts found for the selected filter."
          actionLabel={canCreate ? 'Add Override' : undefined}
          onAction={canCreate ? () => setOverrideModalOpen(true) : undefined}
        />
      ) : (
        <View style={styles.list}>
          {filteredOverrides.map((item) => {
            const isPending = item.approvalStatus === 'pending';
            const isApproved = item.approvalStatus === 'approved';
            const statusVariant = isApproved
              ? 'success'
              : isPending
                ? 'warning'
                : 'danger';
            const typeVariant =
              item.overrideType === 'extra_shift'
                ? 'success'
                : item.overrideType === 'day_off'
                  ? 'danger'
                  : item.overrideType === 'shift_change'
                    ? 'primary'
                    : 'warning';

            return (
              <SMSCard
                key={item.id}
                testID={`override-card-${item.id}`}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <SMSAvatar
                    name={item.staff?.fullName ?? 'Stylist'}
                    uri={item.staff?.profilePhotoUrl}
                    size="sm"
                  />
                  <View style={styles.cardMeta}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: '700',
                      }}
                    >
                      {item.staff?.fullName ?? 'Stylist'}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {formatDateShort(item.overrideDate)} •{' '}
                      {item.startTime && item.endTime
                        ? `${item.startTime} – ${item.endTime}`
                        : 'Full Day'}
                    </Text>
                  </View>
                  <SMSBadge
                    label={item.approvalStatus}
                    variant={statusVariant}
                    size="sm"
                  />
                </View>

                <View style={styles.badgeLine}>
                  <SMSBadge
                    label={
                      OVERRIDE_TYPE_LABELS[item.overrideType] ??
                      item.overrideType.replace(/_/g, ' ')
                    }
                    variant={typeVariant}
                    size="sm"
                  />
                </View>

                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  {item.reason}
                </Text>

                <View style={styles.actionsRow}>
                  {isPending && canApprove ? (
                    <>
                      <SMSButton
                        testID={`approve-override-${item.id}`}
                        title="Approve"
                        variant="outline"
                        size="sm"
                        leftIcon={
                          <CheckCircle2
                            size={13}
                            color={theme.colors.success}
                          />
                        }
                        onPress={() =>
                          void onReview(item.id, { status: 'approved' })
                        }
                      />
                      <SMSButton
                        testID={`reject-override-${item.id}`}
                        title="Reject"
                        variant="outline"
                        size="sm"
                        leftIcon={
                          <XCircle size={13} color={theme.colors.danger} />
                        }
                        onPress={() =>
                          void onReview(item.id, { status: 'rejected' })
                        }
                      />
                    </>
                  ) : null}

                  {canDelete ? (
                    <SMSButton
                      testID={`cancel-override-${item.id}`}
                      title="Cancel"
                      variant="outline"
                      size="sm"
                      leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                      onPress={() => setCancelTarget(item)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}
        </View>
      )}

      <ScheduleOverrideModal
        visible={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        staffList={staffList}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            await onCreateOverride(payload);
            setOverrideModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <ShiftSwapModal
        visible={swapModalOpen}
        onClose={() => setSwapModalOpen(false)}
        staffList={staffList}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            await onCreateSwap(payload);
            setSwapModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <SMSConfirmationDialog
        visible={Boolean(cancelTarget)}
        title="Cancel Schedule Override"
        message={`Cancel ${cancelTarget?.overrideType.replace(/_/g, ' ') ?? ''} for ${cancelTarget?.staff?.fullName ?? 'this employee'} on ${cancelTarget?.overrideDate ?? ''}?`}
        confirmLabel="Cancel Override"
        destructive
        loading={actionLoading}
        onCancel={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          setActionLoading(true);
          try {
            await onCancel(cancelTarget.id);
            setCancelTarget(null);
          } finally {
            setActionLoading(false);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  filterCard: { gap: 10 },
  filterRow: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monthNav: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monthBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: 10 },
  card: { gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardMeta: { flex: 1, gap: 2 },
  badgeLine: { flexDirection: 'row' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
