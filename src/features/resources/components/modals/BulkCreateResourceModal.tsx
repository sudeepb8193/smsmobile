import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSInput,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  BulkCreateResourcesPayload,
  ResourceBranchRef,
  ResourceTypeRecord,
} from '../../types';
import { sanitizeIntegerInput } from '../../utils/resourceHelpers';

export interface BulkCreateResourceModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: BulkCreateResourcesPayload) => Promise<unknown>;
  resourceTypes?: readonly ResourceTypeRecord[];
  branches?: readonly ResourceBranchRef[];
  defaultBranchId?: string;
  allowBranchSelect?: boolean;
  loading?: boolean;
}

function BulkCreateResourceFormBody({
  resourceTypes,
  branches,
  defaultBranchId,
  allowBranchSelect,
  loading,
  onSubmit,
  onClose,
}: {
  resourceTypes: readonly ResourceTypeRecord[];
  branches: readonly ResourceBranchRef[];
  defaultBranchId: string;
  allowBranchSelect: boolean;
  loading: boolean;
  onSubmit: (payload: BulkCreateResourcesPayload) => Promise<unknown>;
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const activeTypes = resourceTypes.filter((t) => t.status === 'active');

  const [resourceTypeId, setResourceTypeId] = useState(
    activeTypes[0]?.id || '',
  );
  const [branchId, setBranchId] = useState(
    defaultBranchId || branches[0]?.id || '',
  );
  const [startingLabel, setStartingLabel] = useState('Chair');
  const [quantity, setQuantity] = useState('4');
  const [startNumber, setStartNumber] = useState('1');
  const [capacity, setCapacity] = useState('1');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [conflicts, setConflicts] = useState<string[]>([]);

  const showBranchDropdown = allowBranchSelect || !defaultBranchId;
  const activeBranchObj = branches.find((b) => b.id === branchId);
  const resolvedBranchName = activeBranchObj
    ? `${activeBranchObj.name}${
        activeBranchObj.code ? ` (${activeBranchObj.code})` : ''
      }`
    : 'Active Branch';

  const previewLabels = useMemo(() => {
    const qty = Math.min(100, Math.max(0, Number(quantity) || 0));
    const start = Math.max(1, Number(startNumber) || 1);
    const prefix = startingLabel.trim();
    if (!prefix || qty <= 0) return [];
    const list: string[] = [];
    for (let i = 0; i < Math.min(qty, 20); i += 1) {
      list.push(`${prefix} ${start + i}`);
    }
    if (qty > 20) {
      list.push(
        `... +${qty - 20} more (ending at ${prefix} ${start + qty - 1})`,
      );
    }
    return list;
  }, [startingLabel, quantity, startNumber]);

  const handleSubmit = async () => {
    setServerError('');
    setConflicts([]);
    const nextErrors: Record<string, string> = {};

    if (!resourceTypeId) nextErrors.resourceTypeId = 'Resource type is required';
    if (!branchId) nextErrors.branchId = 'Branch is required';
    if (!startingLabel.trim()) {
      nextErrors.startingLabel = 'Starting label prefix is required';
    }

    const qtyNum = Number(quantity);
    if (!quantity || !Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 100) {
      nextErrors.quantity = 'Quantity must be between 1 and 100';
    }

    const startNum = Number(startNumber);
    if (!startNumber || !Number.isInteger(startNum) || startNum < 1) {
      nextErrors.startNumber = 'Starting number must be >= 1';
    }

    const capNum = Number(capacity);
    if (!capacity || !Number.isInteger(capNum) || capNum < 1 || capNum > 500) {
      nextErrors.capacity = 'Capacity must be between 1 and 500';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        resourceTypeId,
        branchId,
        startingLabel: startingLabel.trim(),
        quantity: qtyNum,
        startNumber: startNum,
        capacity: capNum,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setServerError(normalized.message || 'Bulk creation failed');
      const details = normalized.details as
        | { conflictingLabels?: unknown }
        | undefined;
      if (Array.isArray(details?.conflictingLabels)) {
        setConflicts(details.conflictingLabels.map(String));
      }
    }
  };

  return (
    <SMSModal
      testID="bulk-resource-modal"
      visible
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Bulk Create Resources"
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
            testID="bulk-resource-submit-btn"
            title={`Create ${Number(quantity) > 0 ? quantity : ''} Resources`}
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
            <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '700' }}>
              {serverError}
            </Text>
            {conflicts.length > 0 ? (
              <Text
                style={{
                  color: theme.colors.danger,
                  fontSize: 11,
                  fontFamily: 'monospace',
                }}
              >
                Conflicting labels: {conflicts.join(', ')}
              </Text>
            ) : null}
          </View>
        ) : null}

        <SMSDropdown
          testID="bulk-resource-type-select"
          label="Resource Type"
          required
          options={activeTypes.map((t) => ({ value: t.id, label: t.name }))}
          value={resourceTypeId}
          onChange={(val) => {
            setResourceTypeId(val);
            setErrors((p) => ({ ...p, resourceTypeId: '' }));
            const matched = activeTypes.find((t) => t.id === val);
            if (
              matched &&
              (!startingLabel ||
                activeTypes.some((t) => t.name === startingLabel))
            ) {
              setStartingLabel(matched.name);
            }
          }}
          error={errors.resourceTypeId || undefined}
        />

        {showBranchDropdown ? (
          <SMSDropdown
            testID="bulk-resource-branch-select"
            label="Branch"
            required
            options={branches.map((b) => ({
              value: b.id,
              label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
            }))}
            value={branchId}
            onChange={(val) => {
              setBranchId(val);
              setErrors((p) => ({ ...p, branchId: '' }));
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
              Branch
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
          </View>
        )}

        <SMSInput
          testID="bulk-starting-label-input"
          label="Starting Label Prefix"
          required
          maxLength={70}
          placeholder="e.g. Chair"
          value={startingLabel}
          onChangeText={(val) => {
            setStartingLabel(val);
            setErrors((p) => ({ ...p, startingLabel: '' }));
          }}
          error={errors.startingLabel || undefined}
        />

        <View style={styles.rowInputs}>
          <View style={styles.flex1}>
            <SMSInput
              testID="bulk-quantity-input"
              label="Quantity"
              required
              keyboardType="number-pad"
              maxLength={3}
              placeholder="4"
              value={quantity}
              onChangeText={(val) => {
                setQuantity(sanitizeIntegerInput(val));
                setErrors((p) => ({ ...p, quantity: '' }));
              }}
              error={errors.quantity || undefined}
            />
          </View>
          <View style={styles.flex1}>
            <SMSInput
              testID="bulk-start-number-input"
              label="Start #"
              required
              keyboardType="number-pad"
              maxLength={4}
              placeholder="1"
              value={startNumber}
              onChangeText={(val) => {
                setStartNumber(sanitizeIntegerInput(val));
                setErrors((p) => ({ ...p, startNumber: '' }));
              }}
              error={errors.startNumber || undefined}
            />
          </View>
          <View style={styles.flex1}>
            <SMSInput
              testID="bulk-capacity-input"
              label="Capacity"
              required
              keyboardType="number-pad"
              maxLength={3}
              placeholder="1"
              value={capacity}
              onChangeText={(val) => {
                setCapacity(sanitizeIntegerInput(val));
                setErrors((p) => ({ ...p, capacity: '' }));
              }}
              error={errors.capacity || undefined}
            />
          </View>
        </View>

        <SMSTextarea
          testID="bulk-notes-input"
          label="Shared Notes (Optional)"
          maxLength={255}
          showCharCount
          placeholder="Optional notes applied to each item"
          value={notes}
          onChangeText={setNotes}
        />

        {previewLabels.length > 0 ? (
          <View
            testID="bulk-labels-preview"
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderSubtle,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 10,
                fontWeight: '700',
                textTransform: 'uppercase',
              }}
            >
              Generated Labels Preview
            </Text>
            <View style={styles.previewWrap}>
              {previewLabels.map((lbl, idx) => (
                <SMSBadge
                  key={`${lbl}-${idx}`}
                  label={lbl}
                  variant="primary"
                  size="sm"
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

export function BulkCreateResourceModal({
  visible,
  onClose,
  onSubmit,
  resourceTypes = [],
  branches = [],
  defaultBranchId = '',
  allowBranchSelect = false,
  loading = false,
}: BulkCreateResourceModalProps) {
  if (!visible) return null;

  return (
    <BulkCreateResourceFormBody
      key={defaultBranchId || 'default'}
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
  errBox: { padding: 10, borderWidth: 1, gap: 4 },
  readOnlyBranch: { gap: 6 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
  },
  rowInputs: { flexDirection: 'row', gap: 8 },
  previewBox: { padding: 12, borderWidth: 1, gap: 8 },
  previewWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
