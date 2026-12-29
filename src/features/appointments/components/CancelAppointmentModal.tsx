import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { XCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal, SMSSwitch, SMSTextarea } from '@/components/ui';
import { useAppointmentMutations, useAppointmentPolicies } from '../hooks/useAppointments';
import type { AppointmentRecord, CancellationReason } from '../types';
import { CANCELLATION_REASON_OPTIONS, formatMoney } from '../utils/appointmentConstants';

export interface CancelAppointmentModalProps {
  visible: boolean;
  onClose: () => void;
  appointment: AppointmentRecord | null;
  orgId?: string | null;
  isPortal?: boolean;
  canWaiveFee?: boolean;
  onCancelled?: (updated: AppointmentRecord) => void;
}

function CancelAppointmentContent({
  visible,
  onClose,
  appointment,
  orgId,
  isPortal = false,
  canWaiveFee = false,
  onCancelled,
}: CancelAppointmentModalProps & { appointment: AppointmentRecord }) {
  const theme = useSmsTheme();
  const [reason, setReason] = useState<CancellationReason>('customer_request');
  const [notes, setNotes] = useState('');
  const [waiveFee, setWaiveFee] = useState(false);
  const [feeWaiveReason, setFeeWaiveReason] = useState('');
  const [hasValidPaymentMethod, setHasValidPaymentMethod] = useState(true);

  const { data: policies } = useAppointmentPolicies(
    appointment.branchId,
    orgId,
    Boolean(visible && appointment.branchId && !isPortal),
  );
  const { cancel } = useAppointmentMutations(orgId);

  const branchFee = policies?.branchPolicy?.cancellationFeeAmount ?? 0;
  const currencyCode = policies?.currencyCode || 'INR';

  const handleSubmit = async () => {
    const updated = await cancel.mutateAsync({
      id: appointment.id,
      isPortal,
      payload: {
        cancellationReason: reason,
        cancellationNotes: notes.trim() || undefined,
        waiveFee: !isPortal && canWaiveFee ? waiveFee : false,
        feeWaiveReason: waiveFee ? feeWaiveReason.trim() || undefined : undefined,
        hasValidPaymentMethod,
      },
    });
    onCancelled?.(updated);
    onClose();
  };

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={`Cancel ${appointment.appointmentCode}`}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Keep Appointment"
            variant="ghost"
            onPress={onClose}
            disabled={cancel.isPending}
          />
          <SMSButton
            title="Confirm Cancellation"
            variant="danger"
            leftIcon={<XCircle size={15} color="#FFFFFF" />}
            loading={cancel.isPending}
            disabled={!reason}
            onPress={() => void handleSubmit()}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDropdown
          label="Cancellation Reason"
          required
          options={
            isPortal
              ? CANCELLATION_REASON_OPTIONS.filter((o) =>
                  ['customer_request', 'other'].includes(o.value),
                )
              : CANCELLATION_REASON_OPTIONS
          }
          value={reason}
          onChange={(val) => setReason(val as CancellationReason)}
        />

        {!isPortal &&
        branchFee > 0 &&
        ['customer_request', 'other'].includes(reason) ? (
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
                Late Cancellation Fee (within cutoff)
              </Text>
              <Text style={[styles.feeAmount, { color: theme.colors.warning }]}>
                {formatMoney(branchFee, currencyCode)}
              </Text>
            </View>

            {canWaiveFee ? (
              <SMSSwitch
                label="Waive applicable fee"
                value={waiveFee}
                onValueChange={setWaiveFee}
              />
            ) : null}

            {waiveFee ? (
              <SMSInput
                label="Waiver Reason"
                placeholder="e.g. Courtesy waiver"
                value={feeWaiveReason}
                onChangeText={setFeeWaiveReason}
                maxLength={255}
              />
            ) : (
              <SMSSwitch
                label="Customer has valid payment method on file"
                value={hasValidPaymentMethod}
                onValueChange={setHasValidPaymentMethod}
              />
            )}
          </View>
        ) : null}

        <SMSTextarea
          label="Cancellation Notes (Optional)"
          minHeight={84}
          maxLength={255}
          showCharCount
          placeholder="Optional details about why this appointment is being cancelled..."
          value={notes}
          onChangeText={setNotes}
        />
      </View>
    </SMSModal>
  );
}

export function CancelAppointmentModal(props: CancelAppointmentModalProps) {
  if (!props.visible || !props.appointment) return null;
  return (
    <CancelAppointmentContent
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
