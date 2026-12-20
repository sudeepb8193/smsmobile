import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  CreateEmergencyContactPayload,
  EmergencyContactPriority,
  StaffEmergencyContactRecord,
} from '../../types';

const PRIORITY_OPTIONS: { value: EmergencyContactPriority; label: string }[] = [
  { value: 'primary', label: 'Primary Contact' },
  { value: 'secondary', label: 'Secondary Contact' },
];

export interface AddEmergencyContactModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateEmergencyContactPayload) => Promise<void> | void;
  loading?: boolean;
  initialData?: StaffEmergencyContactRecord | null;
}

export function AddEmergencyContactModal(props: AddEmergencyContactModalProps) {
  if (!props.visible) return null;
  return (
    <AddEmergencyContactModalBody
      key={props.initialData?.id ?? 'new'}
      {...props}
    />
  );
}

function AddEmergencyContactModalBody({
  visible,
  onClose,
  onSave,
  loading = false,
  initialData = null,
}: AddEmergencyContactModalProps) {
  const [contactName, setContactName] = useState(initialData?.contactName ?? '');
  const [relationship, setRelationship] = useState(initialData?.relationship ?? '');
  const [phoneNumber, setPhoneNumber] = useState(initialData?.phoneNumber ?? '');
  const [priority, setPriority] = useState<EmergencyContactPriority>(
    initialData?.priority === 'primary' ? 'primary' : 'secondary',
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!contactName.trim()) errs.contactName = 'Contact full name is required';
    if (!relationship.trim()) errs.relationship = 'Relationship is required';
    if (!phoneNumber.trim()) {
      errs.phoneNumber = 'Phone number is required';
    } else if (!/^\+?[0-9\s-]{7,15}$/.test(phoneNumber.trim())) {
      errs.phoneNumber = 'Please enter a valid phone number (at least 7 digits)';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onSave({
      contactName: contactName.trim(),
      relationship: relationship.trim(),
      phoneNumber: phoneNumber.trim(),
      priority,
    });
  };

  return (
    <SMSModal
      testID="emergency-contact-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={initialData ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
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
            testID="emergency-contact-submit-btn"
            title={initialData ? 'Update Contact' : 'Save Contact'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSInput
          testID="emergency-name-input"
          label="Contact Full Name"
          required
          placeholder="e.g. Jane Doe"
          value={contactName}
          maxLength={120}
          error={errors.contactName}
          helperText={`${contactName.length}/120 characters`}
          onChangeText={(txt) => {
            setContactName(txt.slice(0, 120));
            if (errors.contactName) setErrors((p) => ({ ...p, contactName: '' }));
          }}
        />
        <SMSInput
          testID="emergency-relationship-input"
          label="Relationship"
          required
          placeholder="e.g. Spouse, Parent, Sibling"
          value={relationship}
          maxLength={60}
          error={errors.relationship}
          onChangeText={(txt) => {
            setRelationship(txt.slice(0, 60));
            if (errors.relationship) setErrors((p) => ({ ...p, relationship: '' }));
          }}
        />
        <SMSInput
          testID="emergency-phone-input"
          label="Phone Number"
          required
          keyboardType="phone-pad"
          placeholder="+91 9876543210"
          value={phoneNumber}
          maxLength={20}
          error={errors.phoneNumber}
          onChangeText={(txt) => {
            setPhoneNumber(txt.slice(0, 20));
            if (errors.phoneNumber) setErrors((p) => ({ ...p, phoneNumber: '' }));
          }}
        />
        <SMSDropdown
          testID="emergency-priority-select"
          label="Contact Priority"
          options={PRIORITY_OPTIONS}
          value={priority}
          helperText="Setting this contact as Primary will automatically designate others as Secondary."
          onChange={setPriority}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
