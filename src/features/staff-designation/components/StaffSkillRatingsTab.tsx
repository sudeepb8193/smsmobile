import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Award,
  CheckCircle2,
  Edit2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, usePermission } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
} from '@/components/ui';
import { ProficiencyDots } from './common/ProficiencyDots';
import { AddEditSkillModal } from './modals/AddEditSkillModal';
import { VerifySkillModal } from './modals/VerifySkillModal';
import type {
  CreateSkillPayload,
  StaffSkillItem,
  UpdateSkillPayload,
} from '../types';

type SkillFilterStatus = 'ALL' | 'VERIFIED' | 'SELF_DECLARED';

export interface StaffSkillRatingsTabProps {
  skills: StaffSkillItem[];
  staffUserId?: string | null;
  branchId?: string | null;
  onAddSkill: (payload: CreateSkillPayload) => Promise<void>;
  onUpdateSkill: (skillId: string, payload: UpdateSkillPayload) => Promise<void>;
  onVerifySkill: (skillId: string, note: string) => Promise<void>;
  onRejectSkill: (skillId: string, reason: string) => Promise<void>;
  onDeleteSkill: (skillId: string) => Promise<void>;
  loading?: boolean;
  readOnly?: boolean;
}

export function StaffSkillRatingsTab({
  skills = [],
  staffUserId = null,
  branchId,
  onAddSkill,
  onUpdateSkill,
  onVerifySkill,
  onRejectSkill,
  onDeleteSkill,
  loading = false,
  readOnly = false,
}: StaffSkillRatingsTabProps) {
  const theme = useSmsTheme();
  const { user } = useAuth();
  const { can } = usePermission(branchId);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<SkillFilterStatus>('ALL');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<StaffSkillItem | null>(null);
  const [verifying, setVerifying] = useState<StaffSkillItem | null>(null);
  const [rejecting, setRejecting] = useState<StaffSkillItem | null>(null);
  const [deleting, setDeleting] = useState<StaffSkillItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isSelf = Boolean(user?.id && staffUserId && user.id === staffUserId);
  const canCreate = !readOnly && can('staff_skill_rating.create');
  const canUpdate = !readOnly && can('staff_skill_rating.update');
  const canDelete = !readOnly && can('staff_skill_rating.delete');
  const canVerify = !readOnly && !isSelf && can('staff_skill_rating.approve');
  const canReject = !readOnly && !isSelf && can('staff_skill_rating.reject');

  const verifiedCount = useMemo(
    () => skills.filter((s) => s.verificationStatus === 'manager_verified').length,
    [skills],
  );

  const filteredSkills = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return skills.filter((s) => {
      const matchSearch = !q || s.skillName.toLowerCase().includes(q);
      const isVerified = s.verificationStatus === 'manager_verified';
      if (filterStatus === 'VERIFIED') return matchSearch && isVerified;
      if (filterStatus === 'SELF_DECLARED') return matchSearch && !isVerified;
      return matchSearch;
    });
  }, [skills, searchTerm, filterStatus]);

  const handleCreate = async (payload: CreateSkillPayload) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onAddSkill(payload);
      setIsAddOpen(false);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to add skill');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (payload: CreateSkillPayload) => {
    if (!editing) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUpdateSkill(editing.id, {
        skillName: payload.skillName,
        proficiencyLevel: payload.proficiencyLevel,
      });
      setEditing(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to update skill');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmVerify = async (note: string) => {
    if (!verifying) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onVerifySkill(verifying.id, note);
      setVerifying(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to verify skill');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejecting) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onRejectSkill(
        rejecting.id,
        'Skill does not meet verification criteria',
      );
      setRejecting(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to reject verification');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onDeleteSkill(deleting.id);
      setDeleting(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to delete skill');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Skill Proficiency & Verification
            </Text>
            <SMSBadge
              label={`${verifiedCount} / ${skills.length} Verified`}
              variant="primary"
              size="sm"
            />
          </View>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 2,
            }}
          >
            Individual technique proficiencies with self-declared vs manager-verified certifications.
          </Text>
        </View>
        {canCreate ? (
          <SMSButton
            testID="add-skill-btn"
            title="Add Skill"
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
            disabled={loading || actionLoading}
            onPress={() => setIsAddOpen(true)}
          />
        ) : null}
      </View>

      {errorMsg ? (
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
            {errorMsg}
          </Text>
        </View>
      ) : null}

      <SMSSearchInput
        testID="skills-search-input"
        placeholder="Search skills (e.g. Balayage, Keratin)..."
        value={searchTerm}
        onChangeText={setSearchTerm}
      />

      <View
        style={[
          styles.filterRow,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.borderSubtle,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        {(['ALL', 'VERIFIED', 'SELF_DECLARED'] as const).map((status) => {
          const active = filterStatus === status;
          const label =
            status === 'ALL'
              ? 'All Skills'
              : status === 'VERIFIED'
                ? 'Verified'
                : 'Self-Declared';
          return (
            <Pressable
              key={status}
              testID={`skills-filter-${status}`}
              onPress={() => setFilterStatus(status)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.colors.primary : 'transparent',
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? theme.colors.onPrimary : theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredSkills.length > 0 ? (
        <View style={styles.list}>
          {filteredSkills.map((sk) => {
            const isVerified = sk.verificationStatus === 'manager_verified';
            return (
              <SMSCard key={sk.id} testID={`skill-card-${sk.id}`} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.bold,
                      flex: 1,
                    }}
                  >
                    {sk.skillName}
                  </Text>
                  <View
                    style={[
                      styles.verifyBadge,
                      {
                        backgroundColor: isVerified
                          ? theme.colors.successSoft
                          : theme.colors.warningSoft,
                        borderRadius: theme.radius.pill,
                      },
                    ]}
                  >
                    {isVerified ? (
                      <ShieldCheck size={12} color={theme.colors.success} />
                    ) : (
                      <ShieldAlert size={12} color={theme.colors.warning} />
                    )}
                    <Text
                      style={{
                        color: isVerified ? theme.colors.success : theme.colors.warning,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {isVerified ? 'Manager Verified' : 'Self-Declared'}
                    </Text>
                  </View>
                </View>

                <ProficiencyDots level={sk.proficiencyLevel} />

                {isVerified && sk.verifiedBy ? (
                  <View
                    style={[
                      styles.verifiedBox,
                      {
                        backgroundColor: theme.colors.successSoft,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.colors.success,
                        fontSize: 11,
                        fontWeight: theme.typography.fontWeights.semibold,
                      }}
                    >
                      Verified by: {sk.verifiedBy.displayName || sk.verifiedBy.email}
                    </Text>
                    {sk.verifiedAt ? (
                      <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                        On {new Date(sk.verifiedAt).toLocaleDateString()}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <View
                  style={[
                    styles.cardFooter,
                    { borderTopColor: theme.colors.borderSubtle },
                  ]}
                >
                  <View style={styles.verifyActions}>
                    {!isVerified && canVerify ? (
                      <SMSButton
                        testID={`verify-skill-btn-${sk.id}`}
                        title="Verify"
                        variant="outline"
                        size="sm"
                        leftIcon={<CheckCircle2 size={13} color={theme.colors.success} />}
                        disabled={actionLoading}
                        onPress={() => setVerifying(sk)}
                      />
                    ) : null}
                    {isVerified && canReject ? (
                      <SMSButton
                        testID={`revoke-skill-btn-${sk.id}`}
                        title="Revoke"
                        variant="ghost"
                        size="sm"
                        leftIcon={<XCircle size={13} color={theme.colors.danger} />}
                        disabled={actionLoading}
                        onPress={() => setRejecting(sk)}
                      />
                    ) : null}
                  </View>

                  <View style={styles.iconActions}>
                    {canUpdate ? (
                      <SMSIconButton
                        testID={`edit-skill-${sk.id}`}
                        accessibilityLabel={`Edit ${sk.skillName}`}
                        icon={<Edit2 size={15} color={theme.colors.textSecondary} />}
                        onPress={() => setEditing(sk)}
                      />
                    ) : null}
                    {canDelete ? (
                      <SMSIconButton
                        testID={`delete-skill-${sk.id}`}
                        accessibilityLabel={`Delete ${sk.skillName}`}
                        icon={<Trash2 size={15} color={theme.colors.danger} />}
                        onPress={() => setDeleting(sk)}
                      />
                    ) : null}
                  </View>
                </View>
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSEmptyState
          icon={<Award size={28} color={theme.colors.primary} />}
          title={searchTerm ? 'No Matching Skills' : 'No Skills Registered'}
          description={
            searchTerm
              ? `No technique proficiencies matched "${searchTerm}".`
              : 'Register employee service specialties and specific styling/spa techniques.'
          }
          actionLabel={canCreate && !searchTerm ? 'Add First Skill' : undefined}
          onAction={canCreate && !searchTerm ? () => setIsAddOpen(true) : undefined}
        />
      )}

      <AddEditSkillModal
        visible={isAddOpen || Boolean(editing)}
        onClose={() => {
          setIsAddOpen(false);
          setEditing(null);
        }}
        onSave={editing ? handleUpdate : handleCreate}
        initialData={editing}
        loading={actionLoading}
        isManager={canVerify}
      />

      <VerifySkillModal
        visible={Boolean(verifying)}
        onClose={() => setVerifying(null)}
        onVerify={handleConfirmVerify}
        skill={verifying}
        loading={actionLoading}
      />

      <SMSConfirmationDialog
        visible={Boolean(rejecting)}
        title={rejecting ? `Revoke Verification – ${rejecting.skillName}` : ''}
        message={`Are you sure you want to revoke the manager verification status for "${rejecting?.skillName ?? ''}"? The skill rating will revert to self-declared.`}
        confirmLabel="Revoke Verification"
        destructive
        loading={actionLoading}
        onCancel={() => setRejecting(null)}
        onConfirm={() => void handleConfirmReject()}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleting)}
        title={deleting ? `Delete Skill – ${deleting.skillName}` : ''}
        message={`Are you sure you want to remove "${deleting?.skillName ?? ''}" from this employee's profile?`}
        confirmLabel="Delete Skill"
        destructive
        loading={actionLoading}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  errorBox: { padding: 10, borderWidth: 1 },
  filterRow: { flexDirection: 'row', borderWidth: 1, padding: 4, gap: 4 },
  filterChip: { flex: 1, paddingVertical: 8, alignItems: 'center' },
  list: { gap: 10 },
  card: { gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  verifyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedBox: { padding: 8, gap: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  verifyActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
