import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSCheckbox, SMSInput, SMSModal } from '@/components/ui';
import type {
  CreateSkillPayload,
  ProficiencyLevel,
  StaffSkillItem,
} from '../../types';

const PROFICIENCY_OPTIONS: { value: ProficiencyLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner (Learning Basics)' },
  { value: 'intermediate', label: 'Intermediate (Competent Practitioner)' },
  { value: 'expert', label: 'Expert (Advanced Specialist)' },
  { value: 'master', label: 'Master (Master Artist / Trainer)' },
];

const QUICK_PICKS = [
  'Balayage',
  'Hair Coloring',
  'Keratin Treatment',
  'Bridal Hair',
  'Precision Bob Cut',
];

export interface AddEditSkillModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateSkillPayload) => Promise<void> | void;
  initialData?: StaffSkillItem | null;
  isManager?: boolean;
  loading?: boolean;
}

export function AddEditSkillModal(props: AddEditSkillModalProps) {
  if (!props.visible) return null;
  return (
    <AddEditSkillModalBody
      key={props.initialData?.id ?? 'new'}
      {...props}
    />
  );
}

function AddEditSkillModalBody({
  visible,
  onClose,
  onSave,
  initialData = null,
  isManager = false,
  loading = false,
}: AddEditSkillModalProps) {
  const theme = useSmsTheme();
  const [skillName, setSkillName] = useState(initialData?.skillName ?? '');
  const [proficiencyLevel, setProficiencyLevel] = useState<ProficiencyLevel>(
    initialData?.proficiencyLevel ?? 'beginner',
  );
  const [verifyImmediately, setVerifyImmediately] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!skillName.trim()) {
      setError('Skill name is required');
      return;
    }

    await onSave({
      skillName: skillName.trim(),
      proficiencyLevel,
      ...(isManager && verifyImmediately && !initialData
        ? { verificationStatus: 'manager_verified' as const }
        : {}),
    });
  };

  return (
    <SMSModal
      testID="skill-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={
        initialData ? 'Update Skill Proficiency' : 'Add Professional Technique / Skill'
      }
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
            testID="skill-submit-btn"
            title={initialData ? 'Update Skill' : 'Save Skill'}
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

        <View style={styles.fieldGroup}>
          <SMSInput
            testID="skill-name-input"
            label="Skill / Technique Name"
            required
            placeholder="e.g. Balayage, Keratin, Gel Extension"
            value={skillName}
            maxLength={100}
            helperText={`${skillName.length}/100 characters`}
            onChangeText={(txt) => {
              setSkillName(txt.slice(0, 100));
              setError('');
            }}
          />

          {!initialData ? (
            <View style={styles.picksRow}>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                Quick picks:
              </Text>
              {QUICK_PICKS.map((pick) => (
                <Pressable
                  key={pick}
                  onPress={() => {
                    setSkillName(pick);
                    setError('');
                  }}
                  style={[
                    styles.pickChip,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                    }}
                  >
                    {pick}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <SMSDropdown
          testID="skill-proficiency-select"
          label="Proficiency Rating"
          required
          options={PROFICIENCY_OPTIONS}
          value={proficiencyLevel}
          onChange={setProficiencyLevel}
        />

        {isManager && !initialData ? (
          <View
            style={[
              styles.verifyBox,
              {
                backgroundColor: theme.colors.successSoft,
                borderColor: theme.colors.success,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <SMSCheckbox
              testID="skill-verify-immediately-checkbox"
              checked={verifyImmediately}
              label="Verify immediately as Manager"
              description="Approve as Manager-Verified rather than Self-Declared."
              onChange={setVerifyImmediately}
            />
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  fieldGroup: { gap: 8 },
  picksRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  pickChip: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  errorBox: { padding: 10, borderWidth: 1 },
  verifyBox: { padding: 12, borderWidth: 1 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
