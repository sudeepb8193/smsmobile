import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Lock, PauseCircle, Trash2, XCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSButton, SMSLoading, SMSModal } from '@/components';
import {
  useBranchBlockersQuery,
  useDeleteBranchMutation,
  useUpdateBranchMutation,
} from '../api/branch.queries';
import type { BranchItem } from '../types';

export interface BranchDeleteModalProps {
  visible: boolean;
  branch: BranchItem | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function BranchDeleteModal({
  visible,
  branch,
  onClose,
  onSuccess,
}: BranchDeleteModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const [actionError, setActionError] = useState<string | null>(null);

  const blockersQuery = useBranchBlockersQuery(
    branch?.id,
    Boolean(visible && branch?.id),
  );
  const deleteMutation = useDeleteBranchMutation();
  const updateMutation = useUpdateBranchMutation(branch?.id ?? '');

  if (!branch) return null;

  const canDelete = blockersQuery.data?.canDelete ?? false;
  const blockers = blockersQuery.data?.blockers;
  const isBusy = deleteMutation.isPending || updateMutation.isPending;

  const handleSoftDelete = async () => {
    try {
      setActionError(null);
      await deleteMutation.mutateAsync(branch.id);
      showToast({
        variant: 'success',
        title: 'Branch Deleted',
        message: `Branch "${branch.name}" was safely deleted.`,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setActionError(normalized.message);
    }
  };

  const handleCloseBranchStatus = async (
    nextStatus: 'temporarily_closed' | 'permanently_closed',
  ) => {
    try {
      setActionError(null);
      await updateMutation.mutateAsync({ status: nextStatus });
      const label =
        nextStatus === 'temporarily_closed' ? 'temporarily closed' : 'permanently closed';
      showToast({
        variant: 'success',
        title: 'Branch Updated',
        message: `Branch "${branch.name}" status changed to ${label}.`,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setActionError(normalized.message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={canDelete ? 'Delete Branch' : 'Branch Deletion Protected'}
      testID="branch-delete-modal"
    >
      <View style={styles.root}>
        {blockersQuery.isLoading ? (
          <SMSLoading label="Verifying branch dependencies and active records..." />
        ) : blockersQuery.isError ? (
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 13 }}>
              {normalizeApiError(blockersQuery.error).message}
            </Text>
          </View>
        ) : !canDelete ? (
          <View style={styles.stack}>
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.warningSoft,
                  borderColor: theme.colors.warning,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Lock size={18} color={theme.colors.warning} />
              <View style={styles.alertContent}>
                <Text style={{ color: theme.colors.warning, fontSize: 13, fontWeight: '700' }}>
                  Deletion Blocked by Retention & Dependency Policy
                </Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                  Branch {branch.name} ({branch.code}) contains active records. Physical deletion is
                  prohibited to preserve history.
                </Text>
              </View>
            </View>

            <View style={styles.blockersGrid}>
              {[
                {
                  label: 'Home / Assigned Staff',
                  count:
                    (blockers?.homeStaffCount ?? 0) + (blockers?.assignedStaffCount ?? 0),
                },
                { label: 'Registered Clients', count: blockers?.customerCount ?? 0 },
                { label: 'Branch Resources', count: blockers?.resourceCount ?? 0 },
                { label: 'Package Purchases', count: blockers?.packageCount ?? 0 },
              ].map((item) => (
                <View
                  key={item.label}
                  style={[
                    styles.blockerCell,
                    {
                      backgroundColor: theme.colors.input,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    {item.label}
                  </Text>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                    {item.count}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
              Recommended Alternative: Close Location
            </Text>

            {actionError ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>{actionError}</Text>
            ) : null}

            <View style={styles.actionsCol}>
              <SMSButton
                testID="branch-temp-close-button"
                title="Temporarily Close"
                variant="outline"
                disabled={isBusy || branch.status === 'temporarily_closed'}
                loading={updateMutation.isPending}
                leftIcon={<PauseCircle size={15} color={theme.colors.warning} />}
                onPress={() => {
                  void handleCloseBranchStatus('temporarily_closed');
                }}
                fullWidth
              />
              <SMSButton
                testID="branch-perm-close-button"
                title="Permanently Close"
                variant="danger"
                disabled={isBusy || branch.status === 'permanently_closed'}
                loading={updateMutation.isPending}
                leftIcon={<XCircle size={15} color="#FFFFFF" />}
                onPress={() => {
                  void handleCloseBranchStatus('permanently_closed');
                }}
                fullWidth
              />
            </View>
          </View>
        ) : (
          <View style={styles.stack}>
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <AlertTriangle size={18} color={theme.colors.danger} />
              <View style={styles.alertContent}>
                <Text style={{ color: theme.colors.danger, fontSize: 13, fontWeight: '700' }}>
                  Confirm Branch Deletion
                </Text>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                  Are you sure you want to soft-delete {branch.name} ({branch.code})? It has 0
                  dependent staff or appointments.
                </Text>
              </View>
            </View>

            {actionError ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>{actionError}</Text>
            ) : null}

            <View style={styles.rowActions}>
              <SMSButton title="Cancel" variant="outline" onPress={onClose} disabled={isBusy} />
              <SMSButton
                testID="confirm-delete-branch-button"
                title="Confirm Delete"
                variant="danger"
                loading={deleteMutation.isPending}
                leftIcon={<Trash2 size={15} color="#FFFFFF" />}
                onPress={() => {
                  void handleSoftDelete();
                }}
              />
            </View>
          </View>
        )}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  root: { paddingVertical: 4 },
  stack: { gap: 12 },
  alertBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderWidth: 1 },
  alertContent: { flex: 1 },
  blockersGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  blockerCell: {
    width: '48%',
    padding: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsCol: { gap: 8 },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});
