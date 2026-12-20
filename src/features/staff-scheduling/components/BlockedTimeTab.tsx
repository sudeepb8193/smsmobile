import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Repeat,
  ShieldAlert,
  Trash2,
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
import { BlockedTimeModal } from './modals/BlockedTimeModal';
import type {
  BlockedTimeRecord,
  BulkCreateBlockedTimePayload,
  CreateBlockedTimePayload,
  SchedulingBranchRef,
  SchedulingStaffRef,
} from '../types';
import { formatDateShort, formatTime12Full } from '../utils';

export interface BlockedTimeTabProps {
  blockedTimes: BlockedTimeRecord[];
  staffList: SchedulingStaffRef[];
  branches?: SchedulingBranchRef[];
  selectedBranchId?: string;
  loading?: boolean;
  onCreate: (payload: CreateBlockedTimePayload) => Promise<void>;
  onBulkCreate: (payload: BulkCreateBlockedTimePayload) => Promise<void>;
  onCancel: (blockId: string) => Promise<void>;
}

export function BlockedTimeTab({
  blockedTimes,
  staffList,
  branches = [],
  selectedBranchId = '',
  loading = false,
  onCreate,
  onBulkCreate,
  onCancel,
}: BlockedTimeTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(selectedBranchId || null);

  const canCreate = can('staff_schedule.create');
  const canDelete = can('staff_schedule.delete');

  const [search, setSearch] = useState('');
  const [staffFilter, setStaffFilter] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');
  const [monthCursor, setMonthCursor] = useState(() => new Date());

  const [modalOpen, setModalOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BlockedTimeRecord | null>(
    null,
  );
  const [actionLoading, setActionLoading] = useState(false);

  const monthDisplay = monthCursor.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  const navigateMonth = (delta: number) => {
    setMonthCursor(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1),
    );
  };

  const filteredBlocks = blockedTimes.filter((block) => {
    if (reasonFilter !== 'all' && block.reasonCategory !== reasonFilter) {
      return false;
    }
    if (staffFilter !== 'all' && block.staffId !== staffFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        Boolean(block.staff?.fullName.toLowerCase().includes(q)) ||
        Boolean(block.note && block.note.toLowerCase().includes(q)) ||
        block.blockDate.includes(q)
      );
    }
    return true;
  });

  if (loading && blockedTimes.length === 0) {
    return <SMSLoading label="Loading blocked time intervals..." />;
  }

  return (
    <View testID="blocked-time-tab" style={styles.container}>
      <SMSCard style={styles.filterCard}>
        <SMSSearchInput
          testID="blocked-search-input"
          placeholder="Search employee, note, or date..."
          value={search}
          onChangeText={setSearch}
        />

        <View style={styles.filterRow}>
          <View style={styles.half}>
            <SMSDropdown
              label="Employee"
              options={[
                { value: 'all', label: 'All Staff' },
                ...staffList.map((s) => ({ value: s.id, label: s.fullName })),
              ]}
              value={staffFilter}
              onChange={setStaffFilter}
            />
          </View>
          <View style={styles.half}>
            <SMSDropdown
              label="Reason"
              options={[
                { value: 'all', label: 'All Reasons' },
                { value: 'training', label: 'Training' },
                { value: 'meeting', label: 'Meeting' },
                { value: 'personal', label: 'Personal' },
                { value: 'other', label: 'Other' },
              ]}
              value={reasonFilter}
              onChange={setReasonFilter}
            />
          </View>
        </View>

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
      </SMSCard>

      {filteredBlocks.length === 0 ? (
        <SMSEmptyState
          icon={<ShieldAlert size={28} color={theme.colors.primary} />}
          title="No Blocked Time Records"
          description="No blocked time intervals recorded for training, meetings, or salon maintenance."
          actionLabel={canCreate ? 'Block Time' : undefined}
          onAction={canCreate ? () => setModalOpen(true) : undefined}
        />
      ) : (
        <View style={styles.list}>
          {filteredBlocks.map((block) => {
            const cat = block.reasonCategory ?? 'other';
            const badgeVariant =
              cat === 'training'
                ? 'primary'
                : cat === 'meeting'
                  ? 'info'
                  : cat === 'personal'
                    ? 'success'
                    : 'neutral';

            return (
              <SMSCard
                key={block.id}
                testID={`blocked-card-${block.id}`}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <SMSAvatar
                    name={block.staff?.fullName ?? 'Stylist'}
                    uri={block.staff?.profilePhotoUrl}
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
                      {block.staff?.fullName ?? 'Stylist'}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {formatDateShort(block.blockDate)}
                    </Text>
                  </View>
                  <SMSBadge
                    label={cat.charAt(0).toUpperCase() + cat.slice(1)}
                    variant={badgeVariant}
                    size="sm"
                  />
                </View>

                <View style={styles.metaRow}>
                  <Clock size={13} color={theme.colors.primary} />
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {formatTime12Full(block.startTime)} –{' '}
                    {formatTime12Full(block.endTime)}
                  </Text>
                  {block.isRecurring ? (
                    <View style={styles.recurPill}>
                      <Repeat size={12} color={theme.colors.primary} />
                      <Text style={{ color: theme.colors.primary, fontSize: 11 }}>
                        Weekly
                      </Text>
                    </View>
                  ) : null}
                </View>

                {block.note ? (
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                    {block.note}
                  </Text>
                ) : null}

                {canDelete ? (
                  <View style={styles.actionsRow}>
                    <SMSButton
                      testID={`cancel-blocked-${block.id}`}
                      title="Remove Block"
                      variant="outline"
                      size="sm"
                      leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                      onPress={() => setCancelTarget(block)}
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      )}

      <BlockedTimeModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        staffList={staffList}
        branches={branches}
        currentBranchId={selectedBranchId}
        loading={actionLoading}
        onSubmit={async (payload) => {
          setActionLoading(true);
          try {
            if ('staffIds' in payload) {
              await onBulkCreate(payload);
            } else {
              await onCreate(payload);
            }
            setModalOpen(false);
          } finally {
            setActionLoading(false);
          }
        }}
      />

      <SMSConfirmationDialog
        visible={Boolean(cancelTarget)}
        title="Remove Blocked Time"
        message={`Remove blocked time (${cancelTarget?.startTime ?? ''} - ${cancelTarget?.endTime ?? ''}) for ${cancelTarget?.staff?.fullName ?? 'this employee'} on ${cancelTarget?.blockDate ?? ''}?`}
        confirmLabel="Remove Block"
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
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recurPill: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 8 },
  actionsRow: { flexDirection: 'row', gap: 8 },
});
