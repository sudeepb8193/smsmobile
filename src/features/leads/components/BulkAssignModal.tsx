import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Users } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSCheckbox,
  SMSModal,
} from '@/components/ui';
import { SMSDropdown, type SMSDropdownOption } from '@/components/forms';
import { isSmsApiError, normalizeApiError } from '@/lib/api/errors';
import { leadsApi } from '../api/leads.api';
import { useLeadLookups, useLeadMutations } from '../hooks/useLeads';
import type { BulkAssignPreviewResponse } from '../types';

export interface BulkAssignModalProps {
  visible: boolean;
  onClose: () => void;
  selectedLeadIds: string[];
  selectedBranchIds?: string[];
  orgId?: string | null;
  branchId?: string;
  onSuccess?: () => void;
}

export function BulkAssignModal({
  visible,
  onClose,
  selectedLeadIds,
  selectedBranchIds = [],
  orgId,
  branchId,
  onSuccess,
}: BulkAssignModalProps) {
  if (!visible) return null;

  return (
    <BulkAssignModalBody
      key={`${selectedLeadIds.join(',')}-${branchId ?? 'all'}`}
      visible={visible}
      onClose={onClose}
      selectedLeadIds={selectedLeadIds}
      selectedBranchIds={selectedBranchIds}
      orgId={orgId}
      branchId={branchId}
      onSuccess={onSuccess}
    />
  );
}

function BulkAssignModalBody({
  visible,
  onClose,
  selectedLeadIds,
  selectedBranchIds = [],
  orgId,
  branchId,
  onSuccess,
}: BulkAssignModalProps) {
  const theme = useSmsTheme();
  const [staffId, setStaffId] = useState('');
  const [confirmCrossBranch, setConfirmCrossBranch] = useState(false);
  const [requireConfirmPrompt, setRequireConfirmPrompt] = useState(false);
  const [previewResult, setPreviewResult] = useState<{
    staffId: string;
    data: BulkAssignPreviewResponse;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { staff } = useLeadLookups(branchId, orgId);
  const { bulkAssign } = useLeadMutations(orgId);

  const staffOptions = useMemo<SMSDropdownOption<string>[]>(
    () =>
      staff.map((st) => ({
        label: st.fullName,
        value: st.id,
        description:
          st.homeBranchName || st.employeeCode || undefined,
      })),
    [staff],
  );

  useEffect(() => {
    if (!staffId || selectedLeadIds.length === 0) return;
    let cancelled = false;
    const branchList =
      selectedBranchIds.length > 0
        ? selectedBranchIds
        : branchId
          ? [branchId]
          : [];
    leadsApi
      .previewAssignCrossBranch(staffId, branchList, orgId)
      .then((res) => {
        if (!cancelled) {
          setPreviewResult({ staffId, data: res });
        }
      })
      .catch(() => {
        // Non-blocking preview check
      });
    return () => {
      cancelled = true;
    };
  }, [staffId, selectedLeadIds, selectedBranchIds, branchId, orgId]);

  const activePreview =
    previewResult && previewResult.staffId === staffId
      ? previewResult.data
      : null;

  const crossBranchCount = activePreview?.mismatchedCount ?? 0;
  const showCrossBranchBox =
    Boolean(activePreview?.isCrossBranch) ||
    crossBranchCount > 0 ||
    requireConfirmPrompt;

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!staffId) {
      setErrorMsg('Please select a staff member to assign these leads.');
      return;
    }
    if (showCrossBranchBox && !confirmCrossBranch) {
      setErrorMsg('Please confirm the cross-branch assignment warning.');
      return;
    }

    try {
      await bulkAssign.mutateAsync({
        leadIds: selectedLeadIds,
        staffId,
        confirmCrossBranch: confirmCrossBranch || undefined,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      if (
        isSmsApiError(err) &&
        err.code === 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED'
      ) {
        setRequireConfirmPrompt(true);
        setErrorMsg(
          err.message || 'Cross-branch assignment confirmation required.',
        );
        return;
      }
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={bulkAssign.isPending ? () => undefined : onClose}
      title="Bulk Reassign Leads"
      subtitle={`Assign ${selectedLeadIds.length} selected lead${
        selectedLeadIds.length === 1 ? '' : 's'
      } to a staff member.`}
      dismissOnBackdropPress={!bulkAssign.isPending}
      showCloseButton={!bulkAssign.isPending}
      testID="lead-bulk-assign-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={bulkAssign.isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title={`Assign (${selectedLeadIds.length})`}
            loading={bulkAssign.isPending}
            onPress={() => void handleSubmit()}
            style={{ flex: 1.4 }}
            testID="lead-bulk-assign-submit"
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.infoPill,
            {
              backgroundColor: theme.colors.primarySoft,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Users size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.primary,
              fontWeight: '700',
              fontSize: 13,
            }}
          >
            {selectedLeadIds.length} leads selected (converted leads excluded)
          </Text>
        </View>

        {errorMsg ? (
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
              {errorMsg}
            </Text>
          </View>
        ) : null}

        <SMSDropdown
          label="Select Staff Member"
          required
          options={staffOptions}
          value={staffId}
          onChange={(val) => {
            setStaffId(val);
            setConfirmCrossBranch(false);
            setRequireConfirmPrompt(false);
          }}
          searchable={staffOptions.length > 5}
          searchPlaceholder="Search staff..."
          testID="lead-bulk-assign-staff"
        />

        {showCrossBranchBox ? (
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
            <View style={styles.warnHeader}>
              <AlertTriangle size={15} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.warning,
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                Cross-Branch Assignment Detected
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {crossBranchCount > 0
                ? `${crossBranchCount} of ${selectedLeadIds.length} selected leads belong to a different branch than this staff member.`
                : 'One or more selected leads belong to another branch.'}
            </Text>
            <SMSCheckbox
              label="Confirm cross-branch assignment for these leads"
              checked={confirmCrossBranch}
              onChange={setConfirmCrossBranch}
            />
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  alertBox: { borderWidth: 1, padding: 10, gap: 6 },
  warnHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerRow: { flexDirection: 'row', gap: 10 },
});
