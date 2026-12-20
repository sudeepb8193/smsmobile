import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSModal } from '@/components/ui';
import type { AddBranchAssignmentPayload, StaffBranchRef } from '../../types';

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface AddBranchAssignmentModalProps {
  visible: boolean;
  onClose: () => void;
  branches: StaffBranchRef[];
  currentBranchId?: string | null;
  onSave: (payload: AddBranchAssignmentPayload) => Promise<void> | void;
  loading?: boolean;
}

export function AddBranchAssignmentModal(props: AddBranchAssignmentModalProps) {
  if (!props.visible) return null;
  return <AddBranchAssignmentModalBody {...props} />;
}

function AddBranchAssignmentModalBody({
  visible,
  onClose,
  branches = [],
  currentBranchId,
  onSave,
  loading = false,
}: AddBranchAssignmentModalProps) {
  const theme = useSmsTheme();
  const [branchId, setBranchId] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(() => new Date());
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const eligibleBranches = useMemo(
    () =>
      branches.filter(
        (b) => b.id !== currentBranchId && b.status !== 'permanently_closed',
      ),
    [branches, currentBranchId],
  );

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!branchId) errs.branchId = 'Please select a target branch';
    const fromStr = toYmd(effectiveFrom);
    const toStr = effectiveTo ? toYmd(effectiveTo) : undefined;
    if (toStr && toStr < fromStr) {
      errs.effectiveTo = 'Effective to date cannot be before effective from date';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onSave({
      branchId,
      assignmentType: 'secondary',
      effectiveFrom: fromStr,
      effectiveTo: toStr,
    });
  };

  return (
    <SMSModal
      testID="assign-branch-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Assign Secondary Branch"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.btn}
          />
          <SMSButton
            testID="assign-branch-submit-btn"
            title="Assign Branch"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 18,
          }}
        >
          Secondary branch access allows the employee to take appointments and shifts at another branch while retaining their Home Branch.
        </Text>

        <SMSDropdown
          testID="assign-branch-select"
          label="Target Branch"
          required
          searchable
          placeholder="Search and select branch..."
          options={eligibleBranches.map((b) => ({
            value: b.id,
            label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
          }))}
          value={branchId}
          error={errors.branchId}
          onChange={(val) => {
            setBranchId(val);
            if (errors.branchId) setErrors((p) => ({ ...p, branchId: '' }));
          }}
        />

        <SMSDatePicker
          label="Effective From"
          required
          value={effectiveFrom}
          onChange={setEffectiveFrom}
        />

        <SMSDatePicker
          label="Effective To (Optional)"
          value={effectiveTo}
          error={errors.effectiveTo}
          onChange={(d) => {
            setEffectiveTo(d);
            if (errors.effectiveTo) setErrors((p) => ({ ...p, effectiveTo: '' }));
          }}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
