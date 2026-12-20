import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import { ProficiencyDots } from '../common/ProficiencyDots';
import type { StaffSkillItem } from '../../types';

export interface VerifySkillModalProps {
  visible: boolean;
  onClose: () => void;
  onVerify: (note: string) => Promise<void> | void;
  skill: StaffSkillItem | null;
  loading?: boolean;
}

export function VerifySkillModal(props: VerifySkillModalProps) {
  if (!props.visible || !props.skill) return null;
  return (
    <VerifySkillModalBody
      key={props.skill.id}
      {...props}
      skill={props.skill}
    />
  );
}

function VerifySkillModalBody({
  visible,
  onClose,
  onVerify,
  skill,
  loading = false,
}: VerifySkillModalProps & { skill: StaffSkillItem }) {
  const theme = useSmsTheme();
  const [note, setNote] = useState('');

  return (
    <SMSModal
      testID="verify-skill-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Verify Employee Skill Proficiency"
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
            testID="verify-skill-confirm-btn"
            title="Approve & Verify"
            variant="primary"
            loading={loading}
            onPress={() => void onVerify(note.trim())}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primary,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.card,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <ShieldCheck size={20} color={theme.colors.primary} />
          </View>
          <View style={styles.infoText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {skill.skillName}
            </Text>
            <ProficiencyDots level={skill.proficiencyLevel} />
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 16,
              }}
            >
              Verifying this skill establishes it as an authorized management credential shown on customer booking profiles.
            </Text>
          </View>
        </View>

        <SMSInput
          testID="verify-skill-note-input"
          label="Verification Note (Optional)"
          placeholder="e.g. Evaluated on live client work. Exceptional color graduation."
          value={note}
          maxLength={255}
          helperText={`${note.length}/255 characters`}
          onChangeText={(txt) => setNote(txt.slice(0, 255))}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  infoCard: { flexDirection: 'row', gap: 12, padding: 12, borderWidth: 1 },
  iconBox: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  infoText: { flex: 1, gap: 6 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
