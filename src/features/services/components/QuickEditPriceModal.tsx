import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type { ServiceRecord } from '../types';
import {
  sanitizeDecimalInput,
  validatePrice,
} from '../utils/serviceValidation';

export interface QuickEditPriceModalProps {
  visible: boolean;
  onClose: () => void;
  service: ServiceRecord | null;
  onSave: (serviceId: string, price: number) => Promise<unknown>;
  isLoading?: boolean;
}

export function QuickEditPriceModal({
  visible,
  onClose,
  service,
  onSave,
  isLoading = false,
}: QuickEditPriceModalProps) {
  const theme = useSmsTheme();
  const [price, setPrice] = useState(() =>
    service?.basePriceAmount !== undefined && service?.basePriceAmount !== null
      ? String(service.basePriceAmount)
      : '',
  );
  const [error, setError] = useState('');

  const handleChange = (val: string) => {
    const cleaned = sanitizeDecimalInput(val);
    setPrice(cleaned);
    setError(cleaned ? validatePrice(cleaned, 'Base price') : '');
  };

  const handleSubmit = async () => {
    if (!service) return;
    const validationError = validatePrice(price, 'Base price');
    if (validationError) {
      setError(validationError);
      return;
    }
    try {
      await onSave(service.id, Number(price));
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <SMSModal
      testID="quick-edit-price-modal"
      visible={visible}
      onClose={isLoading ? () => undefined : onClose}
      dismissOnBackdropPress={!isLoading}
      title={`Quick Edit Price: ${service?.name ?? ''}`}
      footer={
        <View style={styles.actions}>
          <SMSButton
            testID="quick-price-cancel-btn"
            title="Cancel"
            variant="outline"
            disabled={isLoading}
            onPress={onClose}
            style={styles.button}
          />
          <SMSButton
            testID="quick-price-save-btn"
            title="Save Price"
            variant="primary"
            loading={isLoading}
            onPress={() => void handleSubmit()}
            style={styles.button}
          />
        </View>
      }
    >
      <View style={styles.content}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 18,
          }}
        >
          Update the organization-wide base price for this service. Branches using custom overrides will continue using their overrides.
        </Text>

        <SMSInput
          testID="quick-price-input"
          label="Base Price (₹)"
          required
          placeholder="0.00"
          keyboardType="decimal-pad"
          maxLength={11}
          value={price}
          onChangeText={handleChange}
          error={error || undefined}
          helperText={!error ? 'Maximum allowed amount is ₹99,999,999.99' : undefined}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  actions: { flexDirection: 'row', gap: 12 },
  button: { flex: 1 },
});
