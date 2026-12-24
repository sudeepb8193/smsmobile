import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  CreateResourcePayload,
  ResourceBranchRef,
  ResourceRecord,
  ResourceTypeRecord,
  UpdateResourcePayload,
} from '../../types';
import { sanitizeIntegerInput } from '../../utils/resourceHelpers';

export interface ResourceModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CreateResourcePayload | UpdateResourcePayload,
  ) => Promise<unknown>;
  initialData?: ResourceRecord | null;
  resourceTypes?: readonly ResourceTypeRecord[];
  branches?: readonly ResourceBranchRef[];
  defaultBranchId?: string;
  allowBranchSelect?: boolean;
  loading?: boolean;
}

function ResourceFormBody({
  initialData,
  resourceTypes,
  branches,
  defaultBranchId,
  allowBranchSelect,
  loading,
  onSubmit,
  onClose,
}: {
  initialData?: ResourceRecord | null;
  resourceTypes: readonly ResourceTypeRecord[];
  branches: readonly ResourceBranchRef[];
  defaultBranchId: string;
  allowBranchSelect: boolean;
  loading: boolean;
  onSubmit: (
    payload: CreateResourcePayload | UpdateResourcePayload,
  ) => Promise<unknown>;
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const isEditing = Boolean(initialData?.id);
  const activeTypes = resourceTypes.filter(
    (t) => t.status === 'active' || t.id === initialData?.resourceTypeId,
  );

  const [label, setLabel] = useState(initialData?.label || '');
  const [resourceTypeId, setResourceTypeId] = useState(
    initialData?.resourceTypeId || activeTypes[0]?.id || '',
  );
  const [branchId, setBranchId] = useState(
    initialData?.branchId || defaultBranchId || branches[0]?.id || '',
  );
  const [capacity, setCapacity] = useState(
    initialData ? String(initialData.capacity ?? 1) : '1',
  );
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const activeBranchObj = branches.find((b) => b.id === branchId);
  const resolvedBranchName =
    initialData?.branch?.name ||
    (activeBranchObj
      ? `${activeBranchObj.name}${
          activeBranchObj.code ? ` (${activeBranchObj.code})` : ''
        }`
      : 'Active Branch');

  const showBranchDropdown =
    !isEditing && (allowBranchSelect || !defaultBranchId);

  const handleSubmit = async () => {
    setServerError('');
    const nextErrors: Record<string, string> = {};

    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      nextErrors.label = 'Resource label is required';
    } else if (trimmedLabel.length > 80) {
      nextErrors.label = 'Label must not exceed 80 characters';
    }

    if (!resourceTypeId) {
      nextErrors.resourceTypeId = 'Resource type is required';
    }

    if (!isEditing && !branchId) {
      nextErrors.branchId = 'Branch is required';
    }

    const capNum = Number(capacity);
    if (!capacity || !Number.isInteger(capNum) || capNum < 1 || capNum > 500) {
      nextErrors.capacity = 'Capacity must be a whole number between 1 and 500';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      if (isEditing) {
        await onSubmit({
          resourceTypeId,
          label: trimmedLabel,
          capacity: capNum,
          notes: notes.trim() || null,
        });
      } else {
        await onSubmit({
          resourceTypeId,
          branchId,
          label: trimmedLabel,
          capacity: capNum,
          notes: notes.trim() || undefined,
        });
      }
      onClose();
    } catch (err) {
      setServerError(
        normalizeApiError(err).message || 'Failed to save resource',
      );
    }
  };

  return (
    <SMSModal
      testID="resource-modal"
      visible
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={isEditing ? 'Edit Physical Resource' : 'Add Physical Resource'}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={loading}
            onPress={onClose}
            style={styles.flex1}
          />
          <SMSButton
            testID="resource-modal-submit-btn"
            title={isEditing ? 'Save Changes' : 'Create Resource'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.form}>
        {serverError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {serverError}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="resource-label-input"
          label="Resource Label"
          required
          maxLength={80}
          placeholder="e.g. Chair 1 or Treatment Room A"
          value={label}
          onChangeText={(val) => {
            setLabel(val);
            setErrors((prev) => ({ ...prev, label: '' }));
          }}
          error={errors.label || undefined}
        />

        <SMSInput
          testID="resource-capacity-input"
          label="Capacity (Simultaneous Customers)"
          required
          keyboardType="number-pad"
          maxLength={3}
          placeholder="1"
          helperText="Defaults to 1 for exclusive use (max 500)"
          value={capacity}
          onChangeText={(val) => {
            setCapacity(sanitizeIntegerInput(val));
            setErrors((prev) => ({ ...prev, capacity: '' }));
          }}
          error={errors.capacity || undefined}
        />

        <SMSDropdown
          testID="resource-type-select"
          label="Resource Type"
          required
          options={activeTypes.map((t) => ({
            value: t.id,
            label: t.status === 'inactive' ? `${t.name} (Inactive)` : t.name,
          }))}
          value={resourceTypeId}
          onChange={(val) => {
            setResourceTypeId(val);
            setErrors((prev) => ({ ...prev, resourceTypeId: '' }));
          }}
          error={errors.resourceTypeId || undefined}
        />

        {showBranchDropdown ? (
          <SMSDropdown
            testID="resource-branch-select"
            label="Branch"
            required
            options={branches.map((b) => ({
              value: b.id,
              label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
            }))}
            value={branchId}
            onChange={(val) => {
              setBranchId(val);
              setErrors((prev) => ({ ...prev, branchId: '' }));
            }}
            error={errors.branchId || undefined}
          />
        ) : (
          <View style={styles.readOnlyBranch}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              {isEditing ? 'Assigned Branch' : 'Branch'}
            </Text>
            <View
              style={[
                styles.branchPill,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Building2 size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: '600',
                }}
              >
                {resolvedBranchName}
              </Text>
            </View>
            {errors.branchId ? (
              <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                {errors.branchId}
              </Text>
            ) : null}
          </View>
        )}

        <SMSTextarea
          testID="resource-notes-input"
          label="Notes"
          maxLength={255}
          showCharCount
          placeholder="e.g. Chair 3 — hydraulic lever is stiff"
          value={notes}
          onChangeText={setNotes}
        />
      </View>
    </SMSModal>
  );
}

export function ResourceModal({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  resourceTypes = [],
  branches = [],
  defaultBranchId = '',
  allowBranchSelect = false,
  loading = false,
}: ResourceModalProps) {
  if (!visible) return null;

  return (
    <ResourceFormBody
      key={`${initialData?.id || 'new'}-${defaultBranchId || ''}`}
      initialData={initialData}
      resourceTypes={resourceTypes}
      branches={branches}
      defaultBranchId={defaultBranchId}
      allowBranchSelect={allowBranchSelect}
      loading={loading}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  errBox: { padding: 10, borderWidth: 1 },
  readOnlyBranch: { gap: 6 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
