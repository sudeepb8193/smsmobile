import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle, ArrowLeftRight } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';
import type { CreateShiftSwapPayload, SchedulingStaffRef } from '../../types';
import { toYmd } from '../../utils';

export interface ShiftSwapModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateShiftSwapPayload) => Promise<void>;
  staffList?: SchedulingStaffRef[];
  initialStaffAId?: string;
  loading?: boolean;
}

export function ShiftSwapModal(props: ShiftSwapModalProps) {
  if (!props.visible) return null;
  return <ShiftSwapModalBody key="shift-swap" {...props} />;
}

function ShiftSwapModalBody({
  visible,
  onClose,
  onSubmit,
  staffList = [],
  initialStaffAId,
  loading = false,
}: ShiftSwapModalProps) {
  const theme = useSmsTheme();

  const [staffAId, setStaffAId] = useState(
    initialStaffAId ?? staffList[0]?.id ?? '',
  );
  const [staffBId, setStaffBId] = useState(
    staffList.find((s) => s.id !== (initialStaffAId ?? staffList[0]?.id))?.id ??
      '',
  );
  const [dateA, setDateA] = useState<Date>(() => new Date());
  const [dateB, setDateB] = useState<Date>(() => new Date());
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const staffOptions = staffList.map((s) => ({
    value: s.id,
    label: `${s.fullName}${s.employeeCode ? ` (${s.employeeCode})` : ''}`,
  }));

  const staffA = staffList.find((s) => s.id === staffAId);
  const staffB = staffList.find((s) => s.id === staffBId);

  const handleSubmit = async () => {
    setFormError(null);
    if (!staffAId || !staffBId) {
      setFormError('Both employees must be selected');
      return;
    }
    if (staffAId === staffBId) {
      setFormError('Cannot swap shifts with the same employee');
      return;
    }
    if (!reason.trim()) {
      setFormError('A mandatory reason is required for shift swaps');
      return;
    }

    try {
      await onSubmit({
        staffAId,
        staffBId,
        dateA: toYmd(dateA),
        dateB: toYmd(dateB),
        reason: reason.trim(),
      });
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="shift-swap-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Guided 2-Person Shift Swap"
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
            testID="shift-swap-submit-btn"
            title="Confirm Shift Swap"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {formError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.sideCard,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.primary,
              fontSize: 11,
              fontWeight: '700',
            }}
          >
            EMPLOYEE A
          </Text>
          <SMSDropdown
            label="Select Stylist"
            required
            options={staffOptions}
            value={staffAId}
            onChange={setStaffAId}
          />
          <SMSDatePicker
            label="Shift Date"
            required
            value={dateA}
            onChange={setDateA}
          />
        </View>

        <View
          style={[
            styles.sideCard,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.success,
              fontSize: 11,
              fontWeight: '700',
            }}
          >
            EMPLOYEE B
          </Text>
          <SMSDropdown
            label="Select Stylist"
            required
            options={staffOptions.filter((opt) => opt.value !== staffAId)}
            value={staffBId}
            onChange={setStaffBId}
          />
          <SMSDatePicker
            label="Shift Date"
            required
            value={dateB}
            onChange={setDateB}
          />
        </View>

        {staffA && staffB ? (
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={{ color: theme.colors.textPrimary, fontSize: 12, flex: 1 }}>
              <Text style={{ fontWeight: '700' }}>{staffA.fullName}</Text> takes{' '}
              {toYmd(dateB)}
            </Text>
            <ArrowLeftRight size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                flex: 1,
                textAlign: 'right',
              }}
            >
              <Text style={{ fontWeight: '700' }}>{staffB.fullName}</Text> takes{' '}
              {toYmd(dateA)}
            </Text>
          </View>
        ) : null}

        <SMSTextarea
          testID="shift-swap-reason-input"
          label="Reason for Swap (Mandatory Audit Trail)"
          required
          placeholder="e.g. Mutual schedule agreement, weekend family obligations..."
          value={reason}
          maxLength={255}
          helperText={`${reason.length}/255 characters`}
          onChangeText={(t) => setReason(t.slice(0, 255))}
        />

        <View
          style={[
            styles.noticeBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <AlertCircle size={15} color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, flex: 1 }}>
            Both sides of the swap are linked atomically. Cancelling one side
            reverses both linked records.
          </Text>
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: { borderWidth: 1, padding: 10 },
  sideCard: { borderWidth: 1, padding: 12, gap: 10 },
  previewCard: {
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeBox: {
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
});
