import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Building2, Repeat } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import {
  SMSDatePicker,
  SMSDropdown,
  SMSTimePicker,
} from '@/components/forms';
import {
  SMSButton,
  SMSCheckbox,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  BlockReasonCategory,
  ResourceBlockMutationPayload,
  ResourceBlockRecord,
  ResourceBranchRef,
  ResourceRecord,
} from '../../types';
import {
  BLOCK_REASON_OPTIONS,
  formatTime24Value,
  parseIsoDate,
  parseTime24,
  toIsoDateString,
} from '../../utils/resourceHelpers';

export interface ResourceBlockPrefill {
  resourceId?: string;
  branchId?: string;
  blockDate?: string;
  startTime?: string;
  endTime?: string;
}

export interface ResourceBlockModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (args: {
    id?: string;
    isBulk?: boolean;
    dto: ResourceBlockMutationPayload;
  }) => Promise<unknown>;
  initialData?: Partial<ResourceBlockRecord> | null;
  prefill?: ResourceBlockPrefill | null;
  resources?: readonly ResourceRecord[];
  branches?: readonly ResourceBranchRef[];
  currentBranchId?: string;
  allowBranchSelect?: boolean;
  loading?: boolean;
}

function ResourceBlockFormBody({
  initialData,
  prefill,
  resources,
  branches,
  currentBranchId,
  allowBranchSelect,
  loading,
  onSubmit,
  onClose,
}: {
  initialData?: Partial<ResourceBlockRecord> | null;
  prefill?: ResourceBlockPrefill | null;
  resources: readonly ResourceRecord[];
  branches: readonly ResourceBranchRef[];
  currentBranchId: string;
  allowBranchSelect: boolean;
  loading: boolean;
  onSubmit: ResourceBlockModalProps['onSubmit'];
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const isEditing = Boolean(initialData?.id);
  const eligibleResources = resources.filter((r) => r.status !== 'retired');

  const resolvedInitialBranch =
    initialData?.branchId ||
    prefill?.branchId ||
    currentBranchId ||
    branches[0]?.id ||
    '';

  const branchEligibleInit = eligibleResources.filter(
    (r) => !resolvedInitialBranch || r.branchId === resolvedInitialBranch,
  );
  const resolvedInitialResourceId =
    initialData?.resourceId ||
    prefill?.resourceId ||
    branchEligibleInit[0]?.id ||
    eligibleResources[0]?.id ||
    '';

  const [isBulk, setIsBulk] = useState(false);
  const [resourceId, setResourceId] = useState(resolvedInitialResourceId);
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>(
    resolvedInitialResourceId ? [resolvedInitialResourceId] : [],
  );
  const [branchId, setBranchId] = useState(resolvedInitialBranch);
  const [blockDate, setBlockDate] = useState(
    initialData?.blockDate ||
      prefill?.blockDate ||
      toIsoDateString(new Date()),
  );
  const [startTime, setStartTime] = useState(
    initialData?.startTime || prefill?.startTime || '13:00',
  );
  const [endTime, setEndTime] = useState(
    initialData?.endTime || prefill?.endTime || '15:00',
  );
  const [reasonCategory, setReasonCategory] = useState<BlockReasonCategory>(
    initialData?.reasonCategory || 'cleaning',
  );
  const [note, setNote] = useState(initialData?.note || '');
  const [isRecurring, setIsRecurring] = useState(
    Boolean(initialData?.isRecurring),
  );
  const [recurrenceEndDate, setRecurrenceEndDate] = useState(
    initialData?.recurrenceEndDate || '',
  );
  const [formError, setFormError] = useState('');
  const [conflicts, setConflicts] = useState<Record<string, unknown>[]>([]);

  const showBranchDropdown =
    !isEditing && (allowBranchSelect || !currentBranchId);

  const branchResources = eligibleResources.filter(
    (r) => !branchId || r.branchId === branchId,
  );

  const toggleResource = (id: string) => {
    setSelectedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async () => {
    setFormError('');
    setConflicts([]);

    if (!branchId) {
      setFormError('Branch is required');
      return;
    }
    if (!blockDate) {
      setFormError('Block date is required');
      return;
    }
    if (!startTime || !endTime) {
      setFormError('Start time and end time are required');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be later than start time');
      return;
    }
    if (isRecurring && recurrenceEndDate && recurrenceEndDate < blockDate) {
      setFormError('Recurrence end date must be on or after the block date');
      return;
    }

    try {
      if (isEditing && initialData?.id) {
        await onSubmit({
          id: initialData.id,
          dto: {
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate:
              isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      } else if (isBulk) {
        if (selectedResourceIds.length === 0) {
          setFormError('Please select at least one resource to block');
          return;
        }
        await onSubmit({
          isBulk: true,
          dto: {
            resourceIds: selectedResourceIds,
            branchId,
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate:
              isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      } else {
        if (!resourceId) {
          setFormError('Please select a resource');
          return;
        }
        await onSubmit({
          isBulk: false,
          dto: {
            resourceId,
            branchId,
            blockDate,
            startTime,
            endTime,
            reasonCategory,
            note: note.trim() || null,
            isRecurring,
            recurrenceEndDate:
              isRecurring && recurrenceEndDate ? recurrenceEndDate : null,
          },
        });
      }
      onClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFormError(normalized.message || 'Failed to save resource block');
      const details = normalized.details as
        | {
            conflictingAppointments?: Record<string, unknown>[];
            conflictingBlocks?: Record<string, unknown>[];
          }
        | undefined;
      const apptConflicts = Array.isArray(details?.conflictingAppointments)
        ? details.conflictingAppointments
        : [];
      const blkConflicts = Array.isArray(details?.conflictingBlocks)
        ? details.conflictingBlocks
        : [];
      setConflicts([...apptConflicts, ...blkConflicts]);
    }
  };

  return (
    <SMSModal
      testID="resource-block-modal"
      visible
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={isEditing ? 'Edit Resource Block' : 'Block Resource Time'}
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
            testID="resource-block-submit-btn"
            title={isEditing ? 'Save Changes' : 'Block Time'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.form}>
        {formError ? (
          <View
            testID="resource-block-error"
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
              {formError}
            </Text>
            {conflicts.map((c, idx) => (
              <Text
                key={idx}
                style={{
                  color: theme.colors.danger,
                  fontSize: 11,
                  fontFamily: 'monospace',
                }}
              >
                • {String(c.resourceLabel || 'Resource')} —{' '}
                {String(c.appointmentDate || c.blockDate || '')} (
                {String(c.startTime || '')}–{String(c.endTime || '')})
              </Text>
            ))}
          </View>
        ) : null}

        {!isEditing ? (
          <View style={styles.modeRow}>
            <SMSButton
              testID="block-mode-single"
              title="Single Resource"
              size="sm"
              variant={!isBulk ? 'primary' : 'outline'}
              onPress={() => setIsBulk(false)}
              style={styles.flex1}
            />
            <SMSButton
              testID="block-mode-bulk"
              title="Multiple Resources"
              size="sm"
              variant={isBulk ? 'primary' : 'outline'}
              onPress={() => setIsBulk(true)}
              style={styles.flex1}
            />
          </View>
        ) : null}

        {showBranchDropdown ? (
          <SMSDropdown
            testID="block-branch-select"
            label="Branch"
            required
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            value={branchId}
            onChange={(val) => {
              setBranchId(val);
              const nextList = eligibleResources.filter(
                (r) => r.branchId === val,
              );
              setResourceId(nextList[0]?.id || '');
              setSelectedResourceIds(nextList[0]?.id ? [nextList[0].id] : []);
            }}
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
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: '600',
                }}
              >
                {branches.find((b) => b.id === branchId)?.name ||
                  'Active Branch'}
              </Text>
            </View>
          </View>
        )}

        <SMSDatePicker
          testID="block-date-picker"
          label="Block Date"
          required
          value={parseIsoDate(blockDate)}
          onChange={(d) => setBlockDate(toIsoDateString(d))}
        />

        {!isBulk ? (
          <SMSDropdown
            testID="block-resource-select"
            label="Resource"
            required
            disabled={isEditing}
            options={branchResources.map((r) => ({
              value: r.id,
              label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
            }))}
            value={resourceId}
            onChange={setResourceId}
          />
        ) : (
          <View style={styles.bulkListWrap}>
            <View style={styles.bulkHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: '600',
                }}
              >
                Select Resources ({selectedResourceIds.length}){' '}
                <Text style={{ color: theme.colors.danger }}>*</Text>
              </Text>
              <View style={styles.bulkActions}>
                <Pressable
                  onPress={() =>
                    setSelectedResourceIds(branchResources.map((r) => r.id))
                  }
                >
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    Select All
                  </Text>
                </Pressable>
                <Pressable onPress={() => setSelectedResourceIds([])}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Clear
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.bulkOptions}>
              {branchResources.map((r) => {
                const selected = selectedResourceIds.includes(r.id);
                return (
                  <Pressable
                    key={r.id}
                    testID={`block-select-res-${r.id}`}
                    onPress={() => toggleResource(r.id)}
                    style={[
                      styles.bulkOptionRow,
                      {
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surface,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        flex: 1,
                        color: selected
                          ? theme.colors.primary
                          : theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: selected ? '700' : '500',
                      }}
                    >
                      {r.label}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {r.resourceType?.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.timeRow}>
          <View style={styles.flex1}>
            <SMSTimePicker
              testID="block-start-time"
              label="Start Time"
              required
              minuteStep={15}
              startHour={0}
              endHour={23}
              value={parseTime24(startTime)}
              onChange={(val) => setStartTime(formatTime24Value(val))}
            />
          </View>
          <View style={styles.flex1}>
            <SMSTimePicker
              testID="block-end-time"
              label="End Time"
              required
              minuteStep={15}
              startHour={0}
              endHour={23}
              value={parseTime24(endTime)}
              onChange={(val) => setEndTime(formatTime24Value(val))}
            />
          </View>
        </View>

        <SMSDropdown<BlockReasonCategory>
          testID="block-reason-select"
          label="Reason Category"
          required
          options={BLOCK_REASON_OPTIONS}
          value={reasonCategory}
          onChange={setReasonCategory}
        />

        <SMSTextarea
          testID="block-notes-input"
          label="Notes"
          maxLength={255}
          showCharCount
          placeholder="e.g. Deep sanitization, private bridal VIP event..."
          value={note}
          onChangeText={setNote}
        />

        <View
          style={[
            styles.recurrenceBox,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.recurTitle}>
            <Repeat size={14} color={theme.colors.primary} />
            <View style={styles.flex1}>
              <SMSCheckbox
                testID="block-recurring-checkbox"
                checked={isRecurring}
                onChange={setIsRecurring}
                label="Recurring weekly block (same weekday & time)"
              />
            </View>
          </View>

          {isRecurring ? (
            <View style={styles.recurDetails}>
              <View style={styles.recurDateRow}>
                <View style={styles.flex1}>
                  <SMSDatePicker
                    testID="block-recurrence-end-date"
                    label="Recurrence End Date (Optional)"
                    minDate={parseIsoDate(blockDate) ?? undefined}
                    value={parseIsoDate(recurrenceEndDate)}
                    onChange={(d) => setRecurrenceEndDate(toIsoDateString(d))}
                    placeholder="Leave blank for ongoing"
                  />
                </View>
                {recurrenceEndDate ? (
                  <SMSButton
                    title="Clear"
                    variant="ghost"
                    size="sm"
                    onPress={() => setRecurrenceEndDate('')}
                  />
                ) : null}
              </View>

              {!recurrenceEndDate ? (
                <View
                  testID="block-ongoing-warning"
                  style={[
                    styles.ongoingBanner,
                    {
                      backgroundColor: theme.colors.warningSoft,
                      borderColor: theme.colors.warning,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <AlertTriangle size={14} color={theme.colors.warning} />
                  <Text
                    style={{
                      flex: 1,
                      color: theme.colors.textPrimary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    Ongoing — no end date set.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </SMSModal>
  );
}

export function ResourceBlockModal({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  prefill = null,
  resources = [],
  branches = [],
  currentBranchId = '',
  allowBranchSelect = false,
  loading = false,
}: ResourceBlockModalProps) {
  if (!visible) return null;

  return (
    <ResourceBlockFormBody
      key={`${initialData?.id || 'new'}-${prefill?.resourceId || ''}-${prefill?.blockDate || ''}-${prefill?.startTime || ''}`}
      initialData={initialData}
      prefill={prefill}
      resources={resources}
      branches={branches}
      currentBranchId={currentBranchId}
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
  modeRow: { flexDirection: 'row', gap: 8 },
  readOnlyBranch: { gap: 6 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderWidth: 1,
  },
  bulkListWrap: { gap: 6 },
  bulkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bulkActions: { flexDirection: 'row', gap: 12 },
  bulkOptions: { gap: 6 },
  bulkOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  timeRow: { flexDirection: 'row', gap: 10 },
  recurrenceBox: { padding: 12, borderWidth: 1, gap: 10 },
  recurTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recurDetails: { gap: 8 },
  recurDateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  ongoingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
