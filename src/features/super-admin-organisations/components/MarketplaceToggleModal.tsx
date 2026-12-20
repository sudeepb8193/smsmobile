import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Store } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSModal, SMSTextarea } from '@/components/ui';

export interface MarketplaceToggleModalProps {
  visible: boolean;
  targetEnabled: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (targetEnabled: boolean, reason: string) => void;
}

export function MarketplaceToggleModal({
  visible,
  targetEnabled,
  loading = false,
  onCancel,
  onConfirm,
}: MarketplaceToggleModalProps) {
  const theme = useSmsTheme();
  const [reason, setReason] = useState('');

  const handleClose = () => {
    if (loading) return;
    setReason('');
    onCancel();
  };

  return (
    <SMSModal
      testID="marketplace-toggle-modal"
      visible={visible}
      onClose={handleClose}
      dismissOnBackdropPress={!loading}
      showCloseButton={!loading}
      title={targetEnabled ? 'Enable Central Marketplace?' : 'Disable Central Marketplace?'}
      footer={
        <View style={styles.footerRow}>
          <View style={styles.halfBtn}>
            <SMSButton
              title="Cancel"
              variant="outline"
              disabled={loading}
              onPress={handleClose}
              fullWidth
            />
          </View>
          <View style={styles.halfBtn}>
            <SMSButton
              testID="marketplace-confirm-button"
              title={
                loading
                  ? 'Updating...'
                  : targetEnabled
                    ? 'Enable Marketplace'
                    : 'Disable Marketplace'
              }
              variant={targetEnabled ? 'primary' : 'danger'}
              loading={loading}
              disabled={loading}
              onPress={() => onConfirm(targetEnabled, reason)}
              fullWidth
            />
          </View>
        </View>
      }
    >
      <View style={styles.content}>
        <View
          style={[
            styles.iconRow,
            {
              backgroundColor: targetEnabled ? theme.colors.successSoft : theme.colors.dangerSoft,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          {targetEnabled ? (
            <Store size={18} color={theme.colors.success} />
          ) : (
            <AlertTriangle size={18} color={theme.colors.danger} />
          )}
          <Text
            style={{
              flex: 1,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.sm,
              lineHeight: 19,
            }}
          >
            {targetEnabled
              ? 'Enabling the Central Marketplace makes Central Marketplace salons discoverable to public consumers.'
              : 'Disabling the Central Marketplace hides public salon listings. Direct salon website bookings & records remain safe.'}
          </Text>
        </View>

        <SMSTextarea
          label="Reason or Audit Note (Optional)"
          placeholder="e.g. Operational policy update or scheduled maintenance..."
          value={reason}
          onChangeText={setReason}
          maxLength={255}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 12,
    gap: 10,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  halfBtn: {
    flex: 1,
  },
});
