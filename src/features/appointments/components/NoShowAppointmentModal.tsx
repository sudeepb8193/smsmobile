import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { UserX } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal, SMSSwitch, SMSTextarea } from '@/components/ui';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';
import type { AppointmentRecord } from '../types';
import { formatMoney } from '../utils/appointmentConstants';

export interface NoShowAppointmentModalProps {
  visible: boolean;
  onClose: () => void;
  appointment: AppointmentRecord | null;
  orgId?: string | null;
  canWaiveFee?: boolean;
  onMarked?: (updated: AppointmentRecord) => void;
}

function NoShowAppointmentContent({
  visible,
  onClose,
  appointment,
  orgId,
  canWaiveFee = false,
  onMarked,
}: NoShowAppointmentModalProps & { appointment: AppointmentRecord }) {
  const theme = useSmsTheme();
  const [notes, setNotes] = useState('');
  const [waiveFee, setWaiveFee] = useState(false);
  const [feeWaiveReason, setFeeWaiveReason] = useState('');
  const [hasValidPaymentMethod, setHasValidPaymentMethod] = useState(false);

  const { data: policies } = useAppointmentPolicies(
    appointment.branchId,
    orgId,
    Boolean(visible && appointment.branchId),
  );
  const { markNoShow } = useAppointmentMutations(orgId);

  const noShowFee = policies?.branchPolicy?.noShowFeeAmount ?? 0;
  const currencyCode = policies?.currencyCode || 'INR';

  const handleConfirm = async () => {
    const updated = await markNoShow.mutateAsync({
      id: appointment.id,
      payload: {
        notes: notes.trim() || undefined,
        waiveFee: canWaiveFee ? waiveFee : false,
        feeWaiveReason: waiveFee ? feeWaiveReason.trim() || undefined : undefined,
        hasValidPaymentMethod,
      },
    });
    onMarked?.(updated);
    onClose();
  };

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={`Mark No-Show — ${appointment.appointmentCode}`}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="ghost"
            onPress={onClose}
            disabled={markNoShow.isPending}
          />
          <SMSButton
            title="Confirm No-Show"
            variant="danger"
            leftIcon={<UserX size={15} color="#FFFFFF" />}
            loading={markNoShow.isPending}
            onPress={() => void handleConfirm()}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <Text style={{ fontSize: 12, lineHeight: 18, color: theme.colors.textSecondary }}>
          Marking <Text style={{ fontWeight: '700' }}>{appointment.customer?.fullName || 'this customer'}</Text> as a
          no-show will release reserved resources and update customer lifetime risk metrics.
        </Text>

        {noShowFee > 0 ? (
          <View
            style={[
              styles.feeBox,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
              },
            ]}
          >
            <View style={styles.feeRow}>
              <Text style={[styles.feeLabel, { color: theme.colors.textPrimary }]}>
                Configured Branch No-Show Fee
              </Text>
              <Text style={[styles.feeAmount, { color: theme.colors.warning }]}>
                {formatMoney(noShowFee, currencyCode)}
              </Text>
            </View>

            {canWaiveFee ? (
              <SMSSwitch
                label="One-click waive fee"
                value={waiveFee}
                onValueChange={setWaiveFee}
              />
            ) : null}

            {waiveFee ? (
              <SMSInput
                label="Waiver Reason"
                placeholder="e.g. First-time courtesy waiver"
                value={feeWaiveReason}
                onChangeText={setFeeWaiveReason}
                maxLength={255}
              />
            ) : (
              <SMSSwitch
                label="Valid payment method on file (otherwise flagged outstanding)"
                value={hasValidPaymentMethod}
                onValueChange={setHasValidPaymentMethod}
              />
            )}
          </View>
        ) : null}

        <SMSTextarea
          label="Notes (Optional)"
          minHeight={76}
          maxLength={255}
          showCharCount
          placeholder="e.g. Tried calling customer twice..."
          value={notes}
          onChangeText={setNotes}
        />
      </View>
    </SMSModal>
  );
}

export function NoShowAppointmentModal(props: NoShowAppointmentModalProps) {
  if (!props.visible || !props.appointment) return null;
  return (
    <NoShowAppointmentContent
      key={props.appointment.id}
      {...props}
      appointment={props.appointment}
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  feeBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 10 },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  feeLabel: { fontSize: 12, fontWeight: '600', flex: 1 },
  feeAmount: { fontSize: 13, fontWeight: '700' },
  footerRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
