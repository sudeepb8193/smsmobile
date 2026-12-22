import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSModal } from '@/components/ui';
import type { ServiceRecord, ServiceStatus } from '../types';

export interface QuickEditStatusModalProps {
  visible: boolean;
  onClose: () => void;
  service: ServiceRecord | null;
  onSave: (serviceId: string, status: ServiceStatus) => Promise<unknown>;
  isLoading?: boolean;
}

const STATUS_OPTIONS: readonly { label: string; value: ServiceStatus }[] = [
  {
    value: 'active',
    label: 'Active (Available for booking & staff assignment)',
  },
  {
    value: 'inactive',
    label: 'Inactive (Temporarily hidden from catalog)',
  },
  {
    value: 'discontinued',
    label: 'Discontinued (Blocked from new bookings & assignments)',
  },
];

export function QuickEditStatusModal({
  visible,
  onClose,
  service,
  onSave,
  isLoading = false,
}: QuickEditStatusModalProps) {
  const theme = useSmsTheme();
  const [status, setStatus] = useState<ServiceStatus>(
    () => service?.status ?? 'active',
  );

  const handleSubmit = async () => {
    if (!service) return;
    try {
      await onSave(service.id, status);
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <SMSModal
      testID="quick-edit-status-modal"
      visible={visible}
      onClose={isLoading ? () => undefined : onClose}
      dismissOnBackdropPress={!isLoading}
      title={`Update Status: ${service?.name ?? ''}`}
      footer={
        <View style={styles.actions}>
          <SMSButton
            testID="quick-status-cancel-btn"
            title="Cancel"
            variant="outline"
            disabled={isLoading}
            onPress={onClose}
            style={styles.button}
          />
          <SMSButton
            testID="quick-status-save-btn"
            title="Update Status"
            variant="primary"
            loading={isLoading}
            onPress={() => void handleSubmit()}
            style={styles.button}
          />
        </View>
      }
    >
      <View style={styles.content}>
        <SMSDropdown<ServiceStatus>
          testID="quick-status-selector"
          label="Service Status"
          required
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />

        {status === 'discontinued' ? (
          <View
            testID="quick-status-discontinued-notice"
            style={[
              styles.warningBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <AlertCircle size={16} color={theme.colors.danger} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.danger,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              <Text style={{ fontWeight: '700' }}>Discontinued Notice: </Text>
              Setting this service to Discontinued preserves all past appointment and billing history, while immediately blocking new staff assignments and bookings.
            </Text>
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  actions: { flexDirection: 'row', gap: 12 },
  button: { flex: 1 },
});
