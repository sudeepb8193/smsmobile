import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { SMSDropdown } from '@/components/forms';
import { SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import {
  useActiveResourceTypesQuery,
  useRequiredResourcesQuery,
  useServiceMutations,
} from '../../hooks/useServices';
import type {
  RequiredResourceItem,
  ResourceRequirementLevel,
} from '../../types';
import {
  sanitizeIntegerInput,
  validateResourceQuantity,
} from '../../utils/serviceValidation';

export interface RequiredResourcesTabProps {
  serviceId: string;
  organizationId?: string | null;
  activeBranchId?: string | null;
  activeBranchName?: string | null;
  canEdit: boolean;
}

const REQUIREMENT_LEVEL_OPTIONS: readonly {
  value: ResourceRequirementLevel;
  label: string;
}[] = [
  {
    value: 'required',
    label: 'Required (Hard-blocks booking if no room/station is free)',
  },
  {
    value: 'preferred',
    label: 'Preferred (Optimal assignment; still bookable if busy)',
  },
];

export function RequiredResourcesTab({
  serviceId,
  organizationId,
  activeBranchId,
  activeBranchName,
  canEdit,
}: RequiredResourcesTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const { data, isLoading } = useRequiredResourcesQuery(
    serviceId,
    organizationId,
  );
  const { data: activeTypesData } = useActiveResourceTypesQuery(organizationId);
  const mutations = useServiceMutations(organizationId);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [resourceTypeId, setResourceTypeId] = useState('');
  const [quantityRequired, setQuantityRequired] = useState('1');
  const [requirementLevel, setRequirementLevel] =
    useState<ResourceRequirementLevel>('required');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const items = data?.items ?? [];
  const compatibilityWarnings = data?.branchCompatibilityWarnings ?? [];
  const activeBranchWarning = activeBranchName
    ? compatibilityWarnings.find(
        (w) =>
          w.branchId === activeBranchId || w.branchName === activeBranchName,
      )
    : null;

  const activeResourceTypeOptions = (activeTypesData?.items ?? []).map((rt) => ({
    value: rt.id,
    label: `${rt.name} (${rt.category})`,
  }));

  const handleOpenAdd = () => {
    setEditingId(null);
    setResourceTypeId(activeResourceTypeOptions[0]?.value ?? '');
    setQuantityRequired('1');
    setRequirementLevel('required');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: RequiredResourceItem) => {
    setEditingId(item.id);
    setResourceTypeId(item.resourceTypeId);
    setQuantityRequired(String(item.quantityRequired));
    setRequirementLevel(item.requirementLevel);
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingId && !resourceTypeId) {
      showToast({ message: 'Please select a resource type', variant: 'error' });
      return;
    }
    const err = validateResourceQuantity(quantityRequired);
    if (err) {
      showToast({ message: err, variant: 'error' });
      return;
    }

    try {
      const qty = Number(quantityRequired);
      if (editingId) {
        await mutations.updateRequiredResource.mutateAsync({
          serviceId,
          mappingId: editingId,
          dto: { quantityRequired: qty, requirementLevel },
        });
      } else {
        await mutations.addRequiredResource.mutateAsync({
          serviceId,
          dto: { resourceTypeId, quantityRequired: qty, requirementLevel },
        });
      }
      setIsModalOpen(false);
    } catch {
      // Toast handled in mutation
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      await mutations.deleteRequiredResource.mutateAsync({
        serviceId,
        mappingId: deletingId,
      });
      setDeletingId(null);
    } catch {
      // Toast handled in mutation
    }
  };

  if (isLoading) {
    return <SMSLoading label="Loading required resources..." />;
  }

  return (
    <View testID="service-resources-tab" style={styles.container}>
      <SMSCard variant="elevated" style={styles.card}>
        <Text
          style={{
            color: theme.colors.primary,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.bold,
            textTransform: 'uppercase',
          }}
        >
          Physical Resource Allocation
        </Text>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.lg,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Required Rooms, Stations & Equipment
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Define physical resources needed to execute this service so the booking engine prevents double-booking treatment rooms or specialized equipment.
        </Text>

        {activeBranchName ? (
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: activeBranchWarning
                  ? theme.colors.warningSoft
                  : theme.colors.successSoft,
                borderColor: activeBranchWarning
                  ? theme.colors.warning
                  : theme.colors.success,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {activeBranchWarning ? (
              <AlertTriangle size={15} color={theme.colors.warning} />
            ) : (
              <CheckCircle2 size={15} color={theme.colors.success} />
            )}
            <Text
              style={{
                flex: 1,
                color: activeBranchWarning
                  ? theme.colors.warning
                  : theme.colors.success,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.medium,
              }}
            >
              {activeBranchWarning
                ? `Resource limitation at ${activeBranchName}: Lacks ${activeBranchWarning.missingResourceTypeName}`
                : `All required resources available at ${activeBranchName}`}
            </Text>
          </View>
        ) : null}
      </SMSCard>

      {compatibilityWarnings.length > 0 ? (
        <View
          testID="resources-compatibility-warnings"
          style={[
            styles.warningBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <View style={styles.warningTitleRow}>
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.warning,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Branch Compatibility Warnings ({compatibilityWarnings.length})
            </Text>
          </View>
          {compatibilityWarnings.map((w, idx) => (
            <Text
              key={`${w.branchId}-${w.missingResourceTypeId}-${idx}`}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontFamily: 'monospace',
              }}
            >
              • {w.branchName} lacks {w.missingResourceTypeName} (Needs:{' '}
              {w.quantityRequired}, {w.requirementLevel})
            </Text>
          ))}
        </View>
      ) : null}

      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.flex1}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Attached Equipment & Stations
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Specify stations reserved during active appointments.
            </Text>
          </View>

          {canEdit ? (
            <SMSButton
              testID="resources-add-btn"
              title="Add"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={handleOpenAdd}
            />
          ) : null}
        </View>

        {items.length === 0 ? (
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              textAlign: 'center',
              paddingVertical: 16,
            }}
          >
            No physical resources attached to this service yet. Add a treatment room, chair, or machine to prevent room double-booking.
          </Text>
        ) : (
          <View style={styles.itemsList}>
            {items.map((item) => (
              <View
                key={item.id}
                testID={`resource-row-${item.id}`}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flex1}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.sm,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {item.resourceType?.name || 'Resource Type'}
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 10,
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                      }}
                    >
                      {item.resourceType?.category || 'General'}
                    </Text>
                  </View>

                  {canEdit ? (
                    <View style={styles.cardActions}>
                      <SMSIconButton
                        testID={`resource-edit-${item.id}`}
                        accessibilityLabel="Edit resource requirement"
                        variant="outline"
                        onPress={() => handleOpenEdit(item)}
                        icon={<Edit2 size={14} color={theme.colors.primary} />}
                      />
                      <SMSIconButton
                        testID={`resource-delete-${item.id}`}
                        accessibilityLabel="Remove resource requirement"
                        variant="outline"
                        onPress={() => setDeletingId(item.id)}
                        icon={<Trash2 size={14} color={theme.colors.danger} />}
                      />
                    </View>
                  ) : null}
                </View>

                <View style={styles.badgeGroup}>
                  <SMSBadge
                    label={`${item.quantityRequired} unit(s)`}
                    variant="neutral"
                    size="sm"
                  />
                  <SMSBadge
                    label={
                      item.requirementLevel === 'required'
                        ? 'Required (Hard Block)'
                        : 'Preferred (Soft Alloc)'
                    }
                    variant={
                      item.requirementLevel === 'required' ? 'primary' : 'info'
                    }
                    size="sm"
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <SMSModal
        testID="resource-modal"
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          editingId
            ? 'Edit Resource Requirement'
            : 'Add Required Resource to Service'
        }
        footer={
          <View style={styles.actions}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => setIsModalOpen(false)}
              style={styles.flex1}
            />
            <SMSButton
              testID="resource-save-btn"
              title={editingId ? 'Save Requirement' : 'Attach Resource'}
              variant="primary"
              loading={
                mutations.addRequiredResource.isPending ||
                mutations.updateRequiredResource.isPending
              }
              onPress={() => void handleSave()}
              style={styles.flex1}
            />
          </View>
        }
      >
        <View style={styles.modalForm}>
          {!editingId ? (
            <SMSDropdown
              testID="resource-type-select"
              label="Resource Type"
              required
              searchable
              placeholder={
                activeResourceTypeOptions.length > 0
                  ? 'Select active resource type...'
                  : 'No active resource types found'
              }
              options={activeResourceTypeOptions}
              value={resourceTypeId}
              onChange={setResourceTypeId}
            />
          ) : null}

          <SMSInput
            testID="resource-qty-input"
            label="Quantity Required"
            required
            placeholder="1"
            keyboardType="number-pad"
            maxLength={4}
            value={quantityRequired}
            onChangeText={(val) =>
              setQuantityRequired(sanitizeIntegerInput(val))
            }
            error={
              quantityRequired
                ? validateResourceQuantity(quantityRequired) || undefined
                : undefined
            }
          />

          <SMSDropdown<ResourceRequirementLevel>
            testID="resource-level-select"
            label="Requirement Level"
            required
            options={REQUIREMENT_LEVEL_OPTIONS}
            value={requirementLevel}
            onChange={setRequirementLevel}
          />

          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: theme.colors.primarySoft,
                borderColor: theme.colors.primaryBorder,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              <Text style={{ fontWeight: '700' }}>Required vs Preferred: </Text>
              Required resources hard-block customer booking slots unless a matching room or equipment is free. Preferred resources allow booking to continue even if busy.
            </Text>
          </View>
        </View>
      </SMSModal>

      <SMSConfirmationDialog
        testID="resource-delete-dialog"
        visible={Boolean(deletingId)}
        title="Remove Resource Requirement"
        message="Are you sure you want to remove this physical resource requirement from the service?"
        confirmLabel="Remove Resource"
        destructive
        loading={mutations.deleteRequiredResource.isPending}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  card: { gap: 12 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  warningBanner: { padding: 14, borderWidth: 1, gap: 6 },
  warningTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  flex1: { flex: 1 },
  itemsList: { gap: 10 },
  itemCard: { padding: 12, borderWidth: 1, gap: 8 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cardActions: { flexDirection: 'row', gap: 8 },
  modalForm: { gap: 14 },
  infoBanner: { padding: 11, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: 12 },
});
