import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSCard, SMSInput, SMSModal } from '@/components/ui';
import type { StaffBranchRef, TransferHomeBranchPayload } from '../../types';

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface TransferHomeBranchModalProps {
  visible: boolean;
  onClose: () => void;
  branches: StaffBranchRef[];
  currentHomeBranch?: StaffBranchRef | null;
  onTransfer: (payload: TransferHomeBranchPayload) => Promise<void> | void;
  loading?: boolean;
}

export function TransferHomeBranchModal(props: TransferHomeBranchModalProps) {
  if (!props.visible) return null;
  return <TransferHomeBranchModalBody {...props} />;
}

function TransferHomeBranchModalBody({
  visible,
  onClose,
  branches = [],
  currentHomeBranch,
  onTransfer,
  loading = false,
}: TransferHomeBranchModalProps) {
  const theme = useSmsTheme();
  const [newBranchId, setNewBranchId] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(() => new Date());
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const eligibleBranches = useMemo(
    () =>
      branches.filter(
        (b) =>
          b.id !== currentHomeBranch?.id && b.status !== 'permanently_closed',
      ),
    [branches, currentHomeBranch?.id],
  );

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!newBranchId) errs.newBranchId = 'Please select a new destination Home Branch';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onTransfer({
      newBranchId,
      effectiveFrom: toYmd(effectiveFrom),
      reason: reason.trim() || undefined,
    });
  };

  return (
    <SMSModal
      testID="transfer-home-branch-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Transfer Home Branch"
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
            testID="transfer-branch-submit-btn"
            title="Confirm Transfer"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSCard style={styles.currentBox}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            Current Home Branch:{' '}
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {currentHomeBranch?.name ?? 'Unassigned'}
              {currentHomeBranch?.code ? ` (${currentHomeBranch.code})` : ''}
            </Text>
          </Text>
        </SMSCard>

        <SMSDropdown
          testID="transfer-branch-select"
          label="New Home Branch"
          required
          searchable
          placeholder="Search and select new home branch..."
          options={eligibleBranches.map((b) => ({
            value: b.id,
            label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
          }))}
          value={newBranchId}
          error={errors.newBranchId}
          onChange={(val) => {
            setNewBranchId(val);
            if (errors.newBranchId) setErrors((p) => ({ ...p, newBranchId: '' }));
          }}
        />

        <SMSDatePicker
          label="Effective Transfer Date"
          required
          value={effectiveFrom}
          helperText="If future-dated, this transfer will become effective on the designated date."
          onChange={setEffectiveFrom}
        />

        <SMSInput
          label="Transfer Reason (Optional)"
          value={reason}
          maxLength={255}
          placeholder="e.g. Relocation, Branch opening requirement, Staff reassignment"
          onChangeText={(txt) => setReason(txt.slice(0, 255))}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  currentBox: { padding: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
