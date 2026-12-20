import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  AssignedBranchOption,
  BranchAvailabilitySlot,
  SetBranchOverridePayload,
} from '../../types';

export interface BranchOverrideModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: SetBranchOverridePayload) => Promise<void> | void;
  serviceName: string;
  branch: AssignedBranchOption | null;
  currentAvailability: BranchAvailabilitySlot | null;
  loading?: boolean;
}

export function BranchOverrideModal(props: BranchOverrideModalProps) {
  if (!props.visible || !props.branch) return null;
  return (
    <BranchOverrideModalBody
      key={`${props.branch.id}-${props.serviceName}`}
      {...props}
      branch={props.branch}
    />
  );
}

function BranchOverrideModalBody({
  visible,
  onClose,
  onSave,
  serviceName,
  branch,
  currentAvailability,
  loading = false,
}: BranchOverrideModalProps & { branch: AssignedBranchOption }) {
  const theme = useSmsTheme();
  const [isAvailable, setIsAvailable] = useState(
    currentAvailability ? currentAvailability.isAvailable : false,
  );
  const [reason, setReason] = useState(currentAvailability?.reason ?? '');

  const handleSubmit = async () => {
    await onSave({
      branchId: branch.id,
      isAvailable,
      reason: reason.trim() || null,
    });
  };

  return (
    <SMSModal
      testID="branch-override-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Branch Service Availability Exception"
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
            testID="branch-override-submit-btn"
            title="Save Exception"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.contextBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
            }}
          >
            Service:
          </Text>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {serviceName}
          </Text>
          <View style={styles.branchRow}>
            <Building2 size={13} color={theme.colors.textMuted} />
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                flexShrink: 1,
              }}
            >
              Branch:{' '}
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {branch.name}
                {branch.code ? ` (${branch.code})` : ''}
              </Text>
            </Text>
            {branch.isHomeBranch ? (
              <SMSBadge label="Home Branch" variant="primary" size="sm" />
            ) : null}
          </View>
        </View>

        <View style={styles.toggleGroup}>
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Availability Status at this Branch
          </Text>
          <View style={styles.toggleRow}>
            <Pressable
              testID="branch-override-available-btn"
              onPress={() => setIsAvailable(true)}
              style={[
                styles.toggleOption,
                {
                  borderColor: isAvailable
                    ? theme.colors.success
                    : theme.colors.borderSubtle,
                  backgroundColor: isAvailable
                    ? theme.colors.successSoft
                    : theme.colors.card,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: isAvailable ? theme.colors.success : theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: isAvailable
                    ? theme.typography.fontWeights.bold
                    : theme.typography.fontWeights.medium,
                  textAlign: 'center',
                }}
              >
                Available
              </Text>
            </Pressable>

            <Pressable
              testID="branch-override-unavailable-btn"
              onPress={() => setIsAvailable(false)}
              style={[
                styles.toggleOption,
                {
                  borderColor: !isAvailable
                    ? theme.colors.danger
                    : theme.colors.borderSubtle,
                  backgroundColor: !isAvailable
                    ? theme.colors.dangerSoft
                    : theme.colors.card,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: !isAvailable ? theme.colors.danger : theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: !isAvailable
                    ? theme.typography.fontWeights.bold
                    : theme.typography.fontWeights.medium,
                  textAlign: 'center',
                }}
              >
                Not Available (Exception)
              </Text>
            </Pressable>
          </View>
        </View>

        {!isAvailable ? (
          <SMSInput
            testID="branch-override-reason-input"
            label="Reason for Limitation (Optional)"
            placeholder="e.g. Specialized ventilation or equipment unavailable at this location"
            value={reason}
            maxLength={255}
            helperText={`${reason.length}/255 characters • Internal explanation of why this service cannot be booked here.`}
            onChangeText={(txt) => setReason(txt.slice(0, 255))}
          />
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  contextBox: { padding: 12, borderWidth: 1, gap: 4 },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  toggleGroup: { gap: 8 },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleOption: { flex: 1, borderWidth: 1.5, paddingVertical: 12, paddingHorizontal: 8 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
