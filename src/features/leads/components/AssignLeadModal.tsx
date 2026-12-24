import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, UserPlus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSCheckbox,
  SMSModal,
} from '@/components/ui';
import { SMSDropdown, type SMSDropdownOption } from '@/components/forms';
import { isSmsApiError, normalizeApiError } from '@/lib/api/errors';
import { useLeadLookups, useLeadMutations } from '../hooks/useLeads';
import type { LeadDetailRecord, LeadRecord } from '../types';

export interface AssignLeadModalProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | LeadDetailRecord | null;
  orgId?: string | null;
  onSuccess?: () => void;
}

export function AssignLeadModal({
  visible,
  onClose,
  lead,
  orgId,
  onSuccess,
}: AssignLeadModalProps) {
  if (!visible || !lead) return null;

  return (
    <AssignLeadModalBody
      key={`${lead.id}-${lead.activeAssignment?.staffId ?? 'unassigned'}`}
      visible={visible}
      onClose={onClose}
      lead={lead}
      orgId={orgId}
      onSuccess={onSuccess}
    />
  );
}

function AssignLeadModalBody({
  visible,
  onClose,
  lead,
  orgId,
  onSuccess,
}: {
  visible: boolean;
  onClose: () => void;
  lead: LeadRecord | LeadDetailRecord;
  orgId?: string | null;
  onSuccess?: () => void;
}) {
  const theme = useSmsTheme();
  const [staffId, setStaffId] = useState(lead.activeAssignment?.staffId ?? '');
  const [confirmCrossBranch, setConfirmCrossBranch] = useState(false);
  const [requireConfirmPrompt, setRequireConfirmPrompt] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const leadBranchId = lead.branchId ?? lead.branch?.id ?? undefined;
  const { staff } = useLeadLookups(leadBranchId, orgId);
  const { assignLead } = useLeadMutations(orgId);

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

  const selectedStaff = useMemo(
    () => staff.find((st) => st.id === staffId) ?? null,
    [staff, staffId],
  );

  const isCrossBranch = useMemo(() => {
    if (!staffId || !leadBranchId || !selectedStaff) return false;
    if (!selectedStaff.branchIds || selectedStaff.branchIds.length === 0) {
      return false;
    }
    return !selectedStaff.branchIds.includes(leadBranchId);
  }, [staffId, leadBranchId, selectedStaff]);

  const showCrossBranchBox = isCrossBranch || requireConfirmPrompt;

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!staffId) {
      setErrorMsg('Please select a staff member.');
      return;
    }
    if (showCrossBranchBox && !confirmCrossBranch) {
      setErrorMsg(
        'Please confirm the cross-branch assignment warning to continue.',
      );
      return;
    }

    try {
      await assignLead.mutateAsync({
        id: lead.id,
        payload: {
          staffId,
          confirmCrossBranch: confirmCrossBranch || undefined,
        },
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
          err.message ||
            'Staff member belongs to another branch. Check confirmation below to assign.',
        );
        return;
      }
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={assignLead.isPending ? () => undefined : onClose}
      title={lead.activeAssignment ? 'Reassign Lead' : 'Assign Lead'}
      subtitle={`${lead.fullName}${lead.branch?.name ? ` · ${lead.branch.name}` : ''}`}
      dismissOnBackdropPress={!assignLead.isPending}
      showCloseButton={!assignLead.isPending}
      testID="lead-assign-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={assignLead.isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title="Confirm Assignment"
            loading={assignLead.isPending}
            onPress={() => void handleSubmit()}
            style={{ flex: 1.4 }}
            testID="lead-assign-submit"
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.banner}>
          <UserPlus size={16} color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
            {lead.activeAssignment?.staff?.fullName
              ? `Currently assigned to ${lead.activeAssignment.staff.fullName}`
              : 'No active assignee yet'}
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
          testID="lead-assign-staff-select"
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
            <View style={styles.banner}>
              <AlertTriangle size={15} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.warning,
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                Cross-Branch Assignment
              </Text>
            </View>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              This staff member&apos;s home branch does not match the lead&apos;s
              target branch.
            </Text>
            <SMSCheckbox
              label="I confirm assigning this cross-branch staff member"
              checked={confirmCrossBranch}
              onChange={setConfirmCrossBranch}
              testID="lead-assign-confirm-cross-branch"
            />
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  alertBox: { borderWidth: 1, padding: 10, gap: 6 },
  footerRow: { flexDirection: 'row', gap: 10 },
});
