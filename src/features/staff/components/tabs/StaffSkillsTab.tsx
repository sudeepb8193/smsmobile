import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Award, ExternalLink, Plus, Sparkles, Trash2, X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSInput,
} from '@/components/ui';
import { AddQualificationModal } from '../modals/AddQualificationModal';
import type {
  CreateQualificationPayload,
  StaffQualificationRecord,
} from '../../types';

export interface StaffSkillsTabProps {
  branchId?: string | null;
  skills?: StaffQualificationRecord[];
  qualifications?: StaffQualificationRecord[];
  onAddSkill: (payload: CreateQualificationPayload) => Promise<void>;
  onRemoveSkill: (id: string) => Promise<void>;
  onAddQualification: (payload: CreateQualificationPayload) => Promise<void>;
  onRemoveQualification: (id: string) => Promise<void>;
  loading?: boolean;
}

export function StaffSkillsTab({
  branchId,
  skills = [],
  qualifications = [],
  onAddSkill,
  onRemoveSkill,
  onAddQualification,
  onRemoveQualification,
  loading = false,
}: StaffSkillsTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);
  const [newSkillText, setNewSkillText] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const canCreate =
    can('staff_qualification.create') || can('staff_qualification.manage');
  const canDelete =
    can('staff_qualification.delete') || can('staff_qualification.manage');

  const handleAddSkillSubmit = async () => {
    if (!newSkillText.trim()) return;
    await onAddSkill({ recordType: 'skill_tag', title: newSkillText.trim() });
    setNewSkillText('');
  };

  return (
    <View style={styles.container}>
      <SMSCard style={styles.card}>
        <View style={styles.titleRow}>
          <Sparkles size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Skills & Capabilities
          </Text>
        </View>
        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
          Practical techniques, styles, and salon specialties declared for this employee.
        </Text>

        {canCreate ? (
          <View style={styles.quickAddRow}>
            <View style={styles.quickInputWrap}>
              <SMSInput
                testID="staff-quick-skill-input"
                placeholder="e.g. Balayage, Bridal Makeup..."
                value={newSkillText}
                maxLength={150}
                onChangeText={(t) => setNewSkillText(t.slice(0, 150))}
              />
            </View>
            <SMSButton
              testID="staff-quick-skill-btn"
              title="Add Tag"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={13} color={theme.colors.onPrimary} />}
              disabled={!newSkillText.trim() || loading}
              onPress={() => void handleAddSkillSubmit()}
            />
          </View>
        ) : null}

        {skills.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No skill tags added yet.
          </Text>
        ) : (
          <View style={styles.chipsRow}>
            {skills.map((sk) => (
              <View
                key={sk.id}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primary,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: 12,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  {sk.title}
                </Text>
                {canDelete ? (
                  <Pressable onPress={() => void onRemoveSkill(sk.id)}>
                    <X size={12} color={theme.colors.primary} />
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <SMSCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <View style={styles.titleRow}>
              <Award size={16} color={theme.colors.info} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Formal Qualifications & Certifications
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Verified diplomas and accreditations with validity tracking.
            </Text>
          </View>
          {canCreate ? (
            <SMSButton
              testID="add-qualification-btn"
              title="Add"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => setModalOpen(true)}
            />
          ) : null}
        </View>

        {qualifications.length === 0 ? (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No formal qualifications recorded yet.
          </Text>
        ) : (
          <View style={styles.qualList}>
            {qualifications.map((q) => (
              <View
                key={q.id}
                style={[
                  styles.qualCard,
                  {
                    borderColor: q.isExpired
                      ? theme.colors.danger
                      : q.isExpiringSoon
                        ? theme.colors.warning
                        : theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.qualTop}>
                  <View style={styles.headerText}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {q.title}
                    </Text>
                    {q.issuingInstitution ? (
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        {q.issuingInstitution}
                      </Text>
                    ) : null}
                  </View>
                  <SMSBadge
                    label={
                      q.isExpired
                        ? 'Expired'
                        : q.isExpiringSoon
                          ? `Expires in ${q.daysRemaining ?? 0}d`
                          : q.expiryDate
                            ? 'Valid'
                            : 'No Expiry'
                    }
                    variant={
                      q.isExpired
                        ? 'danger'
                        : q.isExpiringSoon
                          ? 'warning'
                          : q.expiryDate
                            ? 'success'
                            : 'neutral'
                    }
                    size="sm"
                  />
                  {canDelete ? (
                    <SMSIconButton
                      accessibilityLabel={`Delete ${q.title}`}
                      icon={<Trash2 size={14} color={theme.colors.danger} />}
                      onPress={() => void onRemoveQualification(q.id)}
                    />
                  ) : null}
                </View>

                {q.certificateNumber ? (
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    Cert #: {q.certificateNumber}
                  </Text>
                ) : null}
                {q.expiryDate ? (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Expires: {new Date(q.expiryDate).toLocaleDateString()}
                  </Text>
                ) : null}
                {q.documentUrl ? (
                  <SMSButton
                    title="View Certificate"
                    variant="ghost"
                    size="sm"
                    leftIcon={<ExternalLink size={12} color={theme.colors.primary} />}
                    onPress={() => void Linking.openURL(q.documentUrl!)}
                  />
                ) : null}
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <AddQualificationModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        loading={loading}
        onSave={async (payload) => {
          await onAddQualification(payload);
          setModalOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1, gap: 2 },
  quickAddRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quickInputWrap: { flex: 1 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  qualList: { gap: 8 },
  qualCard: { borderWidth: 1, padding: 10, gap: 4 },
  qualTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
