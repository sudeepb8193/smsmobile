import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSCheckbox, SMSInput, SMSModal } from '@/components/ui';
import type {
  CreateOrUpdateDesignationPayload,
  DesignationType,
  StaffDesignationItem,
} from '../../types';

const DESIGNATION_OPTIONS: { value: DesignationType; label: string }[] = [
  { value: 'stylist', label: 'Stylist' },
  { value: 'beautician', label: 'Beautician' },
  { value: 'makeup_artist', label: 'Makeup Artist' },
  { value: 'hairdresser', label: 'Hairdresser' },
  { value: 'therapist', label: 'Therapist' },
  { value: 'nail_technician', label: 'Nail Technician' },
  { value: 'other', label: 'Other (Custom)' },
];

export interface AddEditDesignationModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateOrUpdateDesignationPayload) => Promise<void> | void;
  initialData?: StaffDesignationItem | null;
  isFirst?: boolean;
  loading?: boolean;
}

export function AddEditDesignationModal(props: AddEditDesignationModalProps) {
  if (!props.visible) return null;
  return (
    <AddEditDesignationModalBody
      key={`${props.initialData?.id ?? 'new'}-${props.isFirst ? 'first' : 'next'}`}
      {...props}
    />
  );
}

function AddEditDesignationModalBody({
  visible,
  onClose,
  onSave,
  initialData = null,
  isFirst = false,
  loading = false,
}: AddEditDesignationModalProps) {
  const theme = useSmsTheme();
  const [designationType, setDesignationType] = useState<DesignationType>(
    initialData?.designationType ?? 'stylist',
  );
  const [customLabel, setCustomLabel] = useState(initialData?.customLabel ?? '');
  const [yearsOfExperience, setYearsOfExperience] = useState(
    initialData?.yearsOfExperience !== undefined && initialData?.yearsOfExperience !== null
      ? String(initialData.yearsOfExperience)
      : '',
  );
  const [isPrimary, setIsPrimary] = useState(
    isFirst ? true : Boolean(initialData?.isPrimary),
  );
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (designationType === 'other' && !customLabel.trim()) {
      setError('Custom designation label is required when designation is Other');
      return;
    }

    const expNum =
      yearsOfExperience.trim() !== '' ? parseInt(yearsOfExperience.trim(), 10) : null;

    if (expNum !== null && (Number.isNaN(expNum) || expNum < 0 || expNum > 60)) {
      setError('Years of experience must be a number between 0 and 60');
      return;
    }

    await onSave({
      designationType,
      customLabel: designationType === 'other' ? customLabel.trim() : null,
      yearsOfExperience: expNum,
      isPrimary: isFirst ? true : isPrimary,
    });
  };

  return (
    <SMSModal
      testID="designation-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={initialData ? 'Edit Professional Designation' : 'Add Professional Designation'}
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
            testID="designation-submit-btn"
            title={initialData ? 'Update Designation' : 'Add Designation'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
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

        <SMSDropdown
          testID="designation-type-select"
          label="Designation Role"
          required
          options={DESIGNATION_OPTIONS}
          value={designationType}
          onChange={(val) => {
            setDesignationType(val);
            setError('');
          }}
        />

        {designationType === 'other' ? (
          <SMSInput
            testID="designation-custom-label-input"
            label="Custom Designation Title"
            required
            placeholder="e.g. Bridal Specialist, Colorist"
            value={customLabel}
            maxLength={100}
            helperText={`${customLabel.length}/100 characters`}
            onChangeText={(txt) => {
              setCustomLabel(txt.slice(0, 100));
              setError('');
            }}
          />
        ) : null}

        <SMSInput
          testID="designation-experience-input"
          label="Years of Experience (in this role)"
          keyboardType="number-pad"
          placeholder="e.g. 5"
          value={yearsOfExperience}
          helperText="Displayed on client portal as professional credibility signal."
          onChangeText={(txt) => {
            setYearsOfExperience(txt.replace(/[^0-9]/g, ''));
            setError('');
          }}
        />

        <View
          style={[
            styles.primaryBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <SMSCheckbox
            testID="designation-primary-checkbox"
            checked={isFirst ? true : isPrimary}
            disabled={isFirst}
            label="Set as Primary Designation"
            description="Appears on staff badge, appointments, and primary client filters."
            onChange={setIsPrimary}
          />
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  errorBox: { padding: 10, borderWidth: 1 },
  primaryBox: { padding: 12, borderWidth: 1 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
