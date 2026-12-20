import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CalendarOff, Edit, Plus, Trash2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
} from '@/components/ui';
import type { BlackoutPeriodRecord } from '../types';
import { formatShortDate } from '../utils';

export interface BlackoutPeriodsTabProps {
  blackoutPeriods: BlackoutPeriodRecord[];
  isLoading?: boolean;
  onOpenCreateModal: () => void;
  onOpenEditModal: (bp: BlackoutPeriodRecord) => void;
  onDeleteBlackout: (id: string) => Promise<unknown>;
  isDeleting?: boolean;
  canManage?: boolean;
}

export function BlackoutPeriodsTab({
  blackoutPeriods,
  isLoading = false,
  onOpenCreateModal,
  onOpenEditModal,
  onDeleteBlackout,
  isDeleting = false,
  canManage = false,
}: BlackoutPeriodsTabProps) {
  const theme = useSmsTheme();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingId) return;
    await onDeleteBlackout(deletingId);
    setDeletingId(null);
  };

  return (
    <View testID="blackout-periods-tab" style={styles.container}>
      <SMSCard style={styles.headerCard}>
        <View style={styles.titleRow}>
          <CalendarOff size={15} color={theme.colors.danger} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 15,
              fontWeight: '700',
            }}
          >
            Blackout Periods &amp; Peak Restraints
          </Text>
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Safeguard salon staffing levels during festive peaks and seasonal
          surges.
        </Text>
        {canManage ? (
          <SMSButton
            testID="blackout-add-btn"
            title="Add Blackout Window"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} color="#FFFFFF" />}
            onPress={onOpenCreateModal}
          />
        ) : null}
      </SMSCard>

      {isLoading && blackoutPeriods.length === 0 ? (
        <SMSLoading label="Loading blackout periods..." />
      ) : blackoutPeriods.length > 0 ? (
        <View style={styles.list}>
          {blackoutPeriods.map((bp) => {
            const isBlockAll =
              (bp.restrictionType ?? '').toLowerCase() === 'block_all';
            const pct = Number(
              bp.maxPercentageStaffOnLeave ??
                bp.maxAllowedLeavePercentage ??
                20,
            );
            const active = bp.isActive ?? true;

            return (
              <SMSCard
                key={bp.id}
                testID={`blackout-card-${bp.id}`}
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 14,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    {bp.name}
                  </Text>
                  <SMSBadge
                    label={active ? 'Active' : 'Inactive'}
                    variant={active ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>

                <View style={styles.badgesRow}>
                  <SMSBadge
                    label={
                      isBlockAll
                        ? 'Block All Leaves (0%)'
                        : `Limit Max ${pct}% Staff`
                    }
                    variant={isBlockAll ? 'danger' : 'warning'}
                    size="sm"
                  />
                </View>

                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  Period: {formatShortDate(bp.startDate)} —{' '}
                  {formatShortDate(bp.endDate)}
                </Text>

                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  Branches:{' '}
                  {bp.applicableBranchIds && bp.applicableBranchIds.length > 0
                    ? `${bp.applicableBranchIds.length} Branch(es)`
                    : 'All Branches'}{' '}
                  • Exemptions:{' '}
                  {bp.exemptLeaveTypeIds && bp.exemptLeaveTypeIds.length > 0
                    ? `${bp.exemptLeaveTypeIds.length} Leave Type(s)`
                    : 'None'}
                </Text>

                {bp.notes || bp.reason ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: 11,
                      fontStyle: 'italic',
                    }}
                  >
                    &quot;{bp.notes ?? bp.reason}&quot;
                  </Text>
                ) : null}

                {canManage ? (
                  <View style={styles.actionsRow}>
                    <SMSButton
                      testID={`blackout-edit-${bp.id}`}
                      title="Edit"
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit size={13} color={theme.colors.primary} />}
                      onPress={() => onOpenEditModal(bp)}
                    />
                    <SMSButton
                      testID={`blackout-delete-${bp.id}`}
                      title="Delete"
                      variant="outline"
                      size="sm"
                      leftIcon={<Trash2 size={13} color={theme.colors.danger} />}
                      onPress={() => setDeletingId(bp.id)}
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSEmptyState
          title="No Blackout Periods Defined"
          description="Ensure uninterrupted service by defining peak blackout dates."
          actionLabel={canManage ? 'Add Blackout Window' : undefined}
          onAction={canManage ? onOpenCreateModal : undefined}
        />
      )}

      <SMSConfirmationDialog
        visible={Boolean(deletingId)}
        onCancel={() => setDeletingId(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Delete Blackout Period?"
        message="Leave requests falling within this window will no longer be restricted."
        confirmLabel="Yes, Delete Window"
        destructive
        loading={isDeleting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerCard: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { gap: 10 },
  card: { gap: 8 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
