import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Briefcase,
  CheckCircle,
  Edit2,
  Hand,
  HeartHandshake,
  Paintbrush,
  Plus,
  Scissors,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSEmptyState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
} from '@/components/ui';
import { AddEditDesignationModal } from './modals/AddEditDesignationModal';
import type {
  CreateOrUpdateDesignationPayload,
  DesignationType,
  StaffDesignationItem,
} from '../types';

const DESIGNATION_LABELS: Record<DesignationType, string> = {
  stylist: 'Stylist',
  beautician: 'Beautician',
  makeup_artist: 'Makeup Artist',
  hairdresser: 'Hairdresser',
  therapist: 'Therapist',
  nail_technician: 'Nail Technician',
  other: 'Specialist',
};

function renderDesignationIcon(type: DesignationType, color: string) {
  switch (type) {
    case 'stylist':
    case 'hairdresser':
      return <Scissors size={18} color={color} />;
    case 'beautician':
      return <Sparkles size={18} color={color} />;
    case 'makeup_artist':
      return <Paintbrush size={18} color={color} />;
    case 'therapist':
      return <HeartHandshake size={18} color={color} />;
    case 'nail_technician':
      return <Hand size={18} color={color} />;
    default:
      return <UserCheck size={18} color={color} />;
  }
}

export function getDesignationDisplayLabel(des: StaffDesignationItem): string {
  if (des.designationType === 'other') {
    return des.customLabel || 'Other';
  }
  return DESIGNATION_LABELS[des.designationType] ?? des.designationType;
}

export interface StaffDesignationsTabProps {
  designations: StaffDesignationItem[];
  primaryDesignation: StaffDesignationItem | null;
  branchId?: string | null;
  onAddDesignation: (payload: CreateOrUpdateDesignationPayload) => Promise<void>;
  onUpdateDesignation: (
    designationId: string,
    payload: CreateOrUpdateDesignationPayload,
  ) => Promise<void>;
  onSetPrimary: (designationId: string) => Promise<void>;
  onDeleteDesignation: (designationId: string) => Promise<void>;
  loading?: boolean;
  readOnly?: boolean;
}

export function StaffDesignationsTab({
  designations = [],
  primaryDesignation = null,
  branchId,
  onAddDesignation,
  onUpdateDesignation,
  onSetPrimary,
  onDeleteDesignation,
  loading = false,
  readOnly = false,
}: StaffDesignationsTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<StaffDesignationItem | null>(null);
  const [deleting, setDeleting] = useState<StaffDesignationItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const canCreate = !readOnly && can('staff_designation.create');
  const canUpdate = !readOnly && can('staff_designation.update');
  const canDelete = !readOnly && can('staff_designation.delete');

  const handleCreate = async (payload: CreateOrUpdateDesignationPayload) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onAddDesignation(payload);
      setIsAddOpen(false);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to add designation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (payload: CreateOrUpdateDesignationPayload) => {
    if (!editing) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onUpdateDesignation(editing.id, payload);
      setEditing(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to update designation');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetPrimary = async (id: string) => {
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onSetPrimary(id);
    } catch (err) {
      setErrorMsg(
        isSmsApiError(err) ? err.message : 'Failed to set primary designation',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      await onDeleteDesignation(deleting.id);
      setDeleting(null);
    } catch (err) {
      setErrorMsg(isSmsApiError(err) ? err.message : 'Failed to remove designation');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerText}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.md,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Service Provider Designations
          </Text>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              marginTop: 2,
            }}
          >
            Professional service delivery roles shown to customers on booking profiles.
          </Text>
        </View>
        {canCreate ? (
          <SMSButton
            testID="add-designation-btn"
            title="Add"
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

      {primaryDesignation ? (
        <SMSCard
          testID="primary-designation-hero"
          style={[
            styles.heroCard,
            {
              borderColor: theme.colors.primary,
              backgroundColor: theme.colors.primarySoft,
            },
          ]}
        >
          <View style={styles.heroRow}>
            <View
              style={[
                styles.heroIcon,
                {
                  backgroundColor: theme.colors.card,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              {renderDesignationIcon(
                primaryDesignation.designationType,
                theme.colors.primary,
              )}
            </View>
            <View style={styles.heroInfo}>
              <View style={styles.titleBadgeRow}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.md,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {getDesignationDisplayLabel(primaryDesignation)}
                </Text>
                <SMSBadge label="Primary Designation" variant="gold" size="sm" />
              </View>
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  marginTop: 2,
                }}
              >
                {primaryDesignation.yearsOfExperience !== null &&
                primaryDesignation.yearsOfExperience !== undefined
                  ? `${primaryDesignation.yearsOfExperience} yrs experience`
                  : 'Experience not set'}{' '}
                • Featured on booking portal
              </Text>
            </View>
            <Star size={16} color={theme.colors.gold} fill={theme.colors.gold} />
          </View>
        </SMSCard>
      ) : null}

      {designations.length > 0 ? (
        <View style={styles.list}>
          {designations.map((des) => (
            <SMSCard
              key={des.id}
              testID={`designation-card-${des.id}`}
              style={[
                styles.card,
                des.isPrimary
                  ? {
                      borderColor: theme.colors.primary,
                      borderWidth: 1.5,
                    }
                  : null,
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardLeft}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    {renderDesignationIcon(des.designationType, theme.colors.primary)}
                  </View>
                  <View style={styles.cardText}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.sm,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {getDesignationDisplayLabel(des)}
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: theme.typography.fontSizes.xs,
                      }}
                    >
                      {des.yearsOfExperience !== null &&
                      des.yearsOfExperience !== undefined
                        ? `${des.yearsOfExperience} years of experience`
                        : 'Experience not specified'}
                    </Text>
                  </View>
                </View>
                {des.isPrimary ? (
                  <SMSBadge label="Primary" variant="primary" size="sm" />
                ) : null}
              </View>

              <View
                style={[
                  styles.cardFooter,
                  { borderTopColor: theme.colors.borderSubtle },
                ]}
              >
                <View>
                  {!des.isPrimary && canUpdate ? (
                    <SMSButton
                      testID={`set-primary-designation-${des.id}`}
                      title="Set as Primary"
                      variant="ghost"
                      size="sm"
                      leftIcon={<CheckCircle size={13} color={theme.colors.primary} />}
                      disabled={actionLoading}
                      onPress={() => void handleSetPrimary(des.id)}
                    />
                  ) : null}
                </View>
                <View style={styles.iconActions}>
                  {canUpdate ? (
                    <SMSIconButton
                      testID={`edit-designation-${des.id}`}
                      accessibilityLabel={`Edit ${getDesignationDisplayLabel(des)}`}
                      icon={<Edit2 size={15} color={theme.colors.textSecondary} />}
                      onPress={() => setEditing(des)}
                    />
                  ) : null}
                  {canDelete ? (
                    <SMSIconButton
                      testID={`delete-designation-${des.id}`}
                      accessibilityLabel={`Delete ${getDesignationDisplayLabel(des)}`}
                      icon={<Trash2 size={15} color={theme.colors.danger} />}
                      onPress={() => setDeleting(des)}
                    />
                  ) : null}
                </View>
              </View>
            </SMSCard>
          ))}
        </View>
      ) : (
        <SMSEmptyState
          icon={<Briefcase size={28} color={theme.colors.primary} />}
          title="No Professional Designations"
          description="Assign service provider designations (such as Stylist, Beautician, or Colorist) to authorize this employee for service bookings."
          actionLabel={canCreate ? 'Add First Designation' : undefined}
          onAction={canCreate ? () => setIsAddOpen(true) : undefined}
        />
      )}

      <AddEditDesignationModal
        visible={isAddOpen || Boolean(editing)}
        onClose={() => {
          setIsAddOpen(false);
          setEditing(null);
        }}
        onSave={editing ? handleUpdate : handleCreate}
        initialData={editing}
        isFirst={designations.length === 0}
        loading={actionLoading}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleting)}
        title={
          deleting ? `Remove Designation – ${getDesignationDisplayLabel(deleting)}` : ''
        }
        message={
          deleting?.isPrimary
            ? `Are you sure you want to remove the Primary designation "${getDesignationDisplayLabel(deleting)}"? If other designations remain, the next designation will be automatically promoted to Primary.`
            : `Are you sure you want to remove "${deleting ? getDesignationDisplayLabel(deleting) : ''}"?`
        }
        confirmLabel="Remove Designation"
        destructive
        loading={actionLoading}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1 },
  errorBox: { padding: 10, borderWidth: 1 },
  heroCard: { borderWidth: 1.5 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heroInfo: { flex: 1 },
  titleBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  list: { gap: 10 },
  card: { gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconWrap: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  cardText: { flex: 1, gap: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 8,
  },
  iconActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
