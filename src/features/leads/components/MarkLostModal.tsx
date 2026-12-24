import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSConfirmationDialog,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import { SMSDropdown } from '@/components/forms';
import { normalizeApiError } from '@/lib/api/errors';
import { useLeadMutations } from '../hooks/useLeads';
import type { LeadDetailRecord, LeadRecord, LostReasonCategory } from '../types';
import { LOST_REASON_OPTIONS } from '../utils/leadConstants';

export interface MarkLostModalProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | LeadDetailRecord | null;
  orgId?: string | null;
  onSuccess?: () => void;
}

export function MarkLostModal({
  visible,
  onClose,
  lead,
  orgId,
  onSuccess,
}: MarkLostModalProps) {
  if (!visible || !lead) return null;

  return (
    <MarkLostModalBody
      key={lead.id}
      visible={visible}
      onClose={onClose}
      lead={lead}
      orgId={orgId}
      onSuccess={onSuccess}
    />
  );
}

function MarkLostModalBody({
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
  const [lostReasonCategory, setLostReasonCategory] = useState<string>('price');
  const [lostReasonNotes, setLostReasonNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { markLost } = useLeadMutations(orgId);

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!lostReasonCategory) {
      setErrorMsg('Please select a lost reason category.');
      return;
    }

    try {
      await markLost.mutateAsync({
        id: lead.id,
        payload: {
          lostReasonCategory: lostReasonCategory as LostReasonCategory,
          lostReasonNotes: lostReasonNotes.trim() || undefined,
        },
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      visible={visible}
      onClose={markLost.isPending ? () => undefined : onClose}
      title="Mark Lead as Lost"
      subtitle={`Lead: ${lead.fullName}`}
      dismissOnBackdropPress={!markLost.isPending}
      showCloseButton={!markLost.isPending}
      testID="lead-mark-lost-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={markLost.isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title="Mark as Lost"
            variant="danger"
            loading={markLost.isPending}
            onPress={() => void handleSubmit()}
            style={{ flex: 1.4 }}
            testID="lead-mark-lost-submit"
          />
        </View>
      }
    >
      <View style={styles.body}>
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
          label="Lost Reason"
          required
          options={LOST_REASON_OPTIONS}
          value={lostReasonCategory}
          onChange={setLostReasonCategory}
          testID="lead-lost-reason-select"
        />

        <SMSTextarea
          label="Additional Notes (Optional)"
          placeholder="Optional details for reporting (max 255 chars)..."
          value={lostReasonNotes}
          onChangeText={(text) => setLostReasonNotes(text.slice(0, 255))}
          maxLength={255}
        />
      </View>
    </SMSModal>
  );
}

export interface ReopenLeadModalProps {
  visible: boolean;
  onClose: () => void;
  lead?: LeadRecord | LeadDetailRecord | null;
  orgId?: string | null;
  onSuccess?: () => void;
}

export function ReopenLeadModal({
  visible,
  onClose,
  lead,
  orgId,
  onSuccess,
}: ReopenLeadModalProps) {
  const { reopenLead } = useLeadMutations(orgId);

  const handleConfirm = async () => {
    if (!lead) return;
    try {
      await reopenLead.mutateAsync({ id: lead.id });
      onSuccess?.();
      onClose();
    } catch {
      // Toast handled by useLeadMutations
    }
  };

  return (
    <SMSConfirmationDialog
      visible={visible && Boolean(lead)}
      title="Reopen Lead"
      message={
        lead
          ? `Reopen "${lead.fullName}" and move it back to Contacted status so follow-ups can resume?`
          : ''
      }
      confirmLabel="Reopen Lead"
      loading={reopenLead.isPending}
      onConfirm={() => void handleConfirm()}
      onCancel={onClose}
      testID="lead-reopen-dialog"
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  alertBox: { borderWidth: 1, padding: 10 },
  footerRow: { flexDirection: 'row', gap: 10 },
});
