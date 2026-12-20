import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowRightLeft, Ban, Building2, Clock, Home, Plus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { AddBranchAssignmentModal } from '../modals/AddBranchAssignmentModal';
import { TransferHomeBranchModal } from '../modals/TransferHomeBranchModal';
import type {
  AddBranchAssignmentPayload,
  StaffBranchAssignmentRecord,
  StaffBranchRef,
  StaffRecord,
  TransferHomeBranchPayload,
} from '../../types';

export interface StaffBranchesTabProps {
  staff: StaffRecord;
  branches: StaffBranchRef[];
  onAddSecondaryBranch: (payload: AddBranchAssignmentPayload) => Promise<void>;
  onEndSecondaryBranch: (assignmentId: string) => Promise<void>;
  onTransferHomeBranch: (payload: TransferHomeBranchPayload) => Promise<void>;
  loading?: boolean;
}

export function StaffBranchesTab({
  staff,
  branches = [],
  onAddSecondaryBranch,
  onEndSecondaryBranch,
  onTransferHomeBranch,
  loading = false,
}: StaffBranchesTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(staff.homeBranchId);
  const [addSecondaryOpen, setAddSecondaryOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  const allAssignments: StaffBranchAssignmentRecord[] =
    staff.branchAssignments ?? staff.staffBranchAssignments ?? [];
  const secondaryAssignments = allAssignments.filter(
    (b) => b.assignmentType === 'secondary',
  );
  const now = new Date();
  const futureTransfers = allAssignments.filter(
    (b) => b.assignmentType === 'home' && new Date(b.effectiveFrom) > now,
  );

  const canTransfer = can('staff_branch.manage') || can('staff_branch.transfer');
  const canAddSecondary =
    can('staff_branch.create') ||
    can('staff_branch.assign') ||
    can('staff_branch.manage');
  const canEndSecondary =
    can('staff_branch.delete') ||
    can('staff_branch.remove') ||
    can('staff_branch.manage');

  return (
    <View style={styles.container}>
      {futureTransfers.length > 0 ? (
        <SMSCard
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primary,
            },
          ]}
        >
          <View style={styles.alertRow}>
            <Clock size={18} color={theme.colors.primary} />
            <View style={styles.headerText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Scheduled Home Branch Transfer
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                Transfer to {futureTransfers[0]?.branch?.name ?? 'destination branch'} effective{' '}
                {futureTransfers[0]
                  ? new Date(futureTransfers[0].effectiveFrom).toLocaleDateString()
                  : ''}
                .
              </Text>
            </View>
            <SMSBadge label="Scheduled" variant="primary" size="sm" />
          </View>
        </SMSCard>
      ) : null}

      <SMSCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Home size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Designated Home Branch
            </Text>
          </View>
          {canTransfer ? (
            <SMSButton
              testID="transfer-home-branch-btn"
              title="Transfer"
              variant="outline"
              size="sm"
              leftIcon={<ArrowRightLeft size={13} color={theme.colors.textPrimary} />}
              onPress={() => setTransferOpen(true)}
            />
          ) : null}
        </View>

        {staff.homeBranch ? (
          <View
            style={[
              styles.homeBox,
              {
                backgroundColor: theme.colors.cardHover,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.homeTop}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 14,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {staff.homeBranch.name}
              </Text>
              <SMSBadge
                label={staff.homeBranch.status || 'active'}
                variant={staff.homeBranch.status === 'active' ? 'success' : 'neutral'}
                size="sm"
              />
            </View>
            {staff.homeBranch.code ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Code: {staff.homeBranch.code}
              </Text>
            ) : null}
          </View>
        ) : null}
      </SMSCard>

      <SMSCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <View style={styles.headerLeft}>
              <Building2 size={16} color={theme.colors.textSecondary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Secondary Branch Access
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Additional salon branches authorized for appointments and shifts.
            </Text>
          </View>
          {canAddSecondary ? (
            <SMSButton
              testID="add-secondary-branch-btn"
              title="Add"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => setAddSecondaryOpen(true)}
            />
          ) : null}
        </View>

        {secondaryAssignments.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No secondary branches assigned yet.
          </Text>
        ) : (
          <View style={styles.list}>
            {secondaryAssignments.map((assignment) => {
              const isActive =
                !assignment.effectiveTo || new Date(assignment.effectiveTo) > now;
              return (
                <View
                  key={assignment.id}
                  style={[
                    styles.secRow,
                    {
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.headerText}>
                    <View style={styles.homeTop}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 13,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {assignment.branch?.name ?? 'Branch'}
                      </Text>
                      <SMSBadge
                        label={isActive ? 'Active' : 'Ended'}
                        variant={isActive ? 'success' : 'neutral'}
                        size="sm"
                      />
                    </View>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      From: {new Date(assignment.effectiveFrom).toLocaleDateString()}
                      {assignment.effectiveTo
                        ? ` → ${new Date(assignment.effectiveTo).toLocaleDateString()}`
                        : ''}
                    </Text>
                  </View>

                  {isActive && canEndSecondary ? (
                    <SMSButton
                      title="End"
                      variant="outline"
                      size="sm"
                      leftIcon={<Ban size={12} color={theme.colors.danger} />}
                      onPress={() => void onEndSecondaryBranch(assignment.id)}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </SMSCard>

      <AddBranchAssignmentModal
        visible={addSecondaryOpen}
        onClose={() => setAddSecondaryOpen(false)}
        branches={branches}
        currentBranchId={staff.homeBranchId}
        loading={loading}
        onSave={async (payload) => {
          await onAddSecondaryBranch(payload);
          setAddSecondaryOpen(false);
        }}
      />

      <TransferHomeBranchModal
        visible={transferOpen}
        onClose={() => setTransferOpen(false)}
        branches={branches}
        currentHomeBranch={staff.homeBranch}
        loading={loading}
        onTransfer={async (payload) => {
          await onTransferHomeBranch(payload);
          setTransferOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  alertCard: { borderWidth: 1 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  card: { gap: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  headerText: { flex: 1, gap: 2 },
  homeBox: { borderWidth: 1, padding: 10, gap: 4 },
  homeTop: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  list: { gap: 8 },
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 10,
  },
});
