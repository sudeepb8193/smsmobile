import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Clock, RotateCcw } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  StaffAssignedServiceItem,
  UpdateServiceAssignmentPayload,
} from '../../types';

export interface DurationOverrideModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: UpdateServiceAssignmentPayload) => Promise<void> | void;
  assignment: StaffAssignedServiceItem | null;
  loading?: boolean;
}

export function DurationOverrideModal(props: DurationOverrideModalProps) {
  if (!props.visible || !props.assignment) return null;
  return (
    <DurationOverrideModalBody
      key={props.assignment.id}
      {...props}
      assignment={props.assignment}
    />
  );
}

function DurationOverrideModalBody({
  visible,
  onClose,
  onSave,
  assignment,
  loading = false,
}: DurationOverrideModalProps & { assignment: StaffAssignedServiceItem }) {
  const theme = useSmsTheme();
  const [durationMinutes, setDurationMinutes] = useState(
    assignment.durationOverrideMinutes !== null &&
      assignment.durationOverrideMinutes !== undefined
      ? String(assignment.durationOverrideMinutes)
      : '',
  );
  const [error, setError] = useState('');

  const catalogDuration = assignment.catalogDurationMinutes || 60;

  const handleSubmit = async () => {
    setError('');
    if (durationMinutes.trim() === '') {
      await onSave({ durationOverrideMinutes: null });
      return;
    }

    const val = parseInt(durationMinutes.trim(), 10);
    if (Number.isNaN(val) || val <= 0 || val > 720) {
      setError(
        'Duration override must be a positive number between 1 and 720 minutes',
      );
      return;
    }

    await onSave({ durationOverrideMinutes: val });
  };

  const handleReset = async () => {
    setDurationMinutes('');
    await onSave({ durationOverrideMinutes: null });
  };

  return (
    <SMSModal
      testID="duration-override-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Staff Duration Override"
      footer={
        <View style={styles.footerWrap}>
          {assignment.durationOverrideMinutes ? (
            <SMSButton
              testID="duration-reset-btn"
              title="Reset to Catalog"
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw size={14} color={theme.colors.warning} />}
              disabled={loading}
              onPress={() => void handleReset()}
            />
          ) : null}
          <View style={styles.footerButtons}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={onClose}
              disabled={loading}
              style={styles.btn}
            />
            <SMSButton
              testID="duration-submit-btn"
              title="Save Override"
              variant="primary"
              loading={loading}
              onPress={() => void handleSubmit()}
              style={styles.btn}
            />
          </View>
        </View>
      }
    >
      <View style={styles.body}>
        {error ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: theme.typography.fontSizes.xs }}>
              {error}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.summaryBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {assignment.serviceName}
          </Text>
          <View style={styles.catalogRow}>
            <Clock size={13} color={theme.colors.textMuted} />
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
              }}
            >
              Catalog Standard Duration:{' '}
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {catalogDuration} minutes
              </Text>
            </Text>
          </View>
        </View>

        <SMSInput
          testID="duration-override-input"
          label="Staff-Specific Duration (Minutes)"
          keyboardType="number-pad"
          placeholder={`Catalog default (${catalogDuration})`}
          value={durationMinutes}
          helperText="Booking engine uses this customized duration instead of the standard service catalog duration when scheduling this staff member."
          onChangeText={(txt) => {
            setDurationMinutes(txt.replace(/[^0-9]/g, ''));
            setError('');
          }}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  errorBox: { padding: 10, borderWidth: 1 },
  summaryBox: { padding: 12, borderWidth: 1, gap: 6 },
  catalogRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerWrap: { gap: 8 },
  footerButtons: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
