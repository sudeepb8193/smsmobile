import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton } from './SMSButton';
import { SMSModal } from './SMSModal';

export interface SMSConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  testID?: string;
}

export function SMSConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
  testID,
}: SMSConfirmationDialogProps) {
  const theme = useSmsTheme();

  return (
    <SMSModal
      testID={testID}
      visible={visible}
      onClose={loading ? () => undefined : onCancel}
      dismissOnBackdropPress={!loading}
      showCloseButton={!loading}
      title={title}
      footer={
        <View style={styles.actions}>
          <SMSButton
            title={cancelLabel}
            variant="outline"
            disabled={loading}
            onPress={onCancel}
            style={styles.button}
          />
          <SMSButton
            title={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            loading={loading}
            onPress={onConfirm}
            style={styles.button}
          />
        </View>
      }
    >
      <Text
        style={[
          styles.message,
          {
            color: theme.colors.textSecondary,
            fontSize: theme.typography.fontSizes.md,
          },
        ]}
      >
        {message}
      </Text>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  message: { lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 12 },
  button: { flex: 1 },
});
