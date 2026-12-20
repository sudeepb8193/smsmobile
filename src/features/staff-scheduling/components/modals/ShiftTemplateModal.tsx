import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Building2, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSTimePicker } from '@/components/forms';
import {
  SMSButton,
  SMSCheckbox,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import type {
  CreateShiftTemplatePayload,
  SchedulingBranchRef,
  ShiftColorTag,
  ShiftTemplateRecord,
  ShiftTemplateStatus,
  UpdateShiftTemplatePayload,
} from '../../types';
import { SHIFT_COLOR_HEX, fromTimeValue, toTimeValue } from '../../utils';

const COLOR_PALETTE: { key: ShiftColorTag; label: string }[] = [
  { key: 'blue', label: 'Blue' },
  { key: 'green', label: 'Green' },
  { key: 'amber', label: 'Amber' },
  { key: 'purple', label: 'Purple' },
  { key: 'rose', label: 'Rose' },
  { key: 'teal', label: 'Teal' },
  { key: 'indigo', label: 'Indigo' },
  { key: 'cyan', label: 'Cyan' },
  { key: 'emerald', label: 'Emerald' },
  { key: 'default', label: 'Slate' },
];

export interface ShiftTemplateModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CreateShiftTemplatePayload | UpdateShiftTemplatePayload,
  ) => Promise<void>;
  initialData?: ShiftTemplateRecord | null;
  branches?: SchedulingBranchRef[];
  loading?: boolean;
}

export function ShiftTemplateModal(props: ShiftTemplateModalProps) {
  if (!props.visible) return null;
  return (
    <ShiftTemplateModalBody
      key={props.initialData?.id ?? 'new-template'}
      {...props}
    />
  );
}

function ShiftTemplateModalBody({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  branches = [],
  loading = false,
}: ShiftTemplateModalProps) {
  const theme = useSmsTheme();

  const [name, setName] = useState(initialData?.name ?? '');
  const [startTime, setStartTime] = useState(initialData?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(initialData?.endTime ?? '17:00');
  const [hasBreak, setHasBreak] = useState(
    Boolean(initialData?.breakStartTime && initialData?.breakEndTime),
  );
  const [breakStartTime, setBreakStartTime] = useState(
    initialData?.breakStartTime ?? '13:00',
  );
  const [breakEndTime, setBreakEndTime] = useState(
    initialData?.breakEndTime ?? '14:00',
  );
  const [colorTag, setColorTag] = useState<ShiftColorTag>(
    initialData?.colorTag ?? 'blue',
  );
  const [scope, setScope] = useState<'org' | 'branch'>(
    initialData?.branchId ? 'branch' : 'org',
  );
  const [branchId, setBranchId] = useState(initialData?.branchId ?? '');
  const [status, setStatus] = useState<ShiftTemplateStatus>(
    initialData?.status ?? 'active',
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setFormError(null);
    if (!name.trim()) {
      setFormError('Template name is required');
      return;
    }
    if (!startTime || !endTime) {
      setFormError('Start time and End time are required');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be after start time');
      return;
    }
    if (hasBreak) {
      if (!breakStartTime || !breakEndTime) {
        setFormError('Break start and end times must both be specified');
        return;
      }
      if (breakEndTime <= breakStartTime) {
        setFormError('Break end time must be after break start time');
        return;
      }
      if (breakStartTime < startTime || breakEndTime > endTime) {
        setFormError(
          'Break window must fall entirely within the shift working hours',
        );
        return;
      }
    }
    if (scope === 'branch' && !branchId) {
      setFormError('Please select a branch for branch-specific scope');
      return;
    }

    const payload: CreateShiftTemplatePayload | UpdateShiftTemplatePayload = {
      name: name.trim(),
      startTime,
      endTime,
      breakStartTime: hasBreak ? breakStartTime : null,
      breakEndTime: hasBreak ? breakEndTime : null,
      colorTag,
      branchId: scope === 'branch' ? branchId : null,
      ...(initialData ? { status } : {}),
    };

    try {
      await onSubmit(payload);
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="shift-template-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={initialData ? 'Edit Shift Template' : 'Create New Shift Template'}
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
            testID="shift-template-submit-btn"
            title={initialData ? 'Save Changes' : 'Create Template'}
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {formError ? (
          <View
            style={[
              styles.errBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="shift-template-name-input"
          label="Template Name"
          required
          placeholder="e.g. Morning Shift, Evening 1-9"
          value={name}
          maxLength={80}
          helperText={`${name.length}/80 characters`}
          onChangeText={(t) => setName(t.slice(0, 80))}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSTimePicker
              testID="shift-template-start-picker"
              label="Start Time"
              required
              startHour={0}
              endHour={23}
              value={toTimeValue(startTime)}
              onChange={(v) => setStartTime(fromTimeValue(v))}
            />
          </View>
          <View style={styles.half}>
            <SMSTimePicker
              testID="shift-template-end-picker"
              label="End Time"
              required
              startHour={0}
              endHour={23}
              value={toTimeValue(endTime)}
              onChange={(v) => setEndTime(fromTimeValue(v))}
            />
          </View>
        </View>

        <SMSCheckbox
          testID="shift-template-break-toggle"
          label="Include standard break window during shift"
          checked={hasBreak}
          onChange={setHasBreak}
        />

        {hasBreak ? (
          <View style={styles.row}>
            <View style={styles.half}>
              <SMSTimePicker
                label="Break Start"
                startHour={0}
                endHour={23}
                value={toTimeValue(breakStartTime)}
                onChange={(v) => setBreakStartTime(fromTimeValue(v))}
              />
            </View>
            <View style={styles.half}>
              <SMSTimePicker
                label="Break End"
                startHour={0}
                endHour={23}
                value={toTimeValue(breakEndTime)}
                onChange={(v) => setBreakEndTime(fromTimeValue(v))}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Template Scope
          </Text>
          <View style={styles.row}>
            <Pressable
              testID="shift-template-scope-org"
              onPress={() => setScope('org')}
              style={[
                styles.scopeCard,
                {
                  borderRadius: theme.radius.lg,
                  borderColor:
                    scope === 'org' ? theme.colors.primary : theme.colors.border,
                  backgroundColor:
                    scope === 'org'
                      ? theme.colors.primarySoft
                      : theme.colors.cardHover,
                },
              ]}
            >
              <Sparkles size={15} color={theme.colors.primary} />
              <View style={styles.scopeText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Org-Wide
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  All branches
                </Text>
              </View>
            </Pressable>

            <Pressable
              testID="shift-template-scope-branch"
              onPress={() => setScope('branch')}
              style={[
                styles.scopeCard,
                {
                  borderRadius: theme.radius.lg,
                  borderColor:
                    scope === 'branch'
                      ? theme.colors.primary
                      : theme.colors.border,
                  backgroundColor:
                    scope === 'branch'
                      ? theme.colors.primarySoft
                      : theme.colors.cardHover,
                },
              ]}
            >
              <Building2 size={15} color={theme.colors.primary} />
              <View style={styles.scopeText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Branch Specific
                </Text>
                <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                  One location
                </Text>
              </View>
            </Pressable>
          </View>

          {scope === 'branch' ? (
            <SMSDropdown
              testID="shift-template-branch-select"
              label="Select Branch"
              placeholder="Choose branch location..."
              options={branches.map((b) => ({
                value: b.id,
                label: `${b.name}${b.code ? ` (${b.code})` : ''}`,
              }))}
              value={branchId}
              onChange={setBranchId}
            />
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Visual Color Tag
          </Text>
          <View style={styles.colorRow}>
            {COLOR_PALETTE.map((c) => {
              const selected = colorTag === c.key;
              return (
                <Pressable
                  key={c.key}
                  testID={`shift-color-${c.key}`}
                  accessibilityLabel={`${c.label} color tag`}
                  onPress={() => setColorTag(c.key)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: SHIFT_COLOR_HEX[c.key],
                      borderWidth: selected ? 3 : 1,
                      borderColor: selected
                        ? theme.colors.textPrimary
                        : 'transparent',
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        {initialData ? (
          <SMSDropdown
            label="Template Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive (Retired)' },
            ]}
            value={status}
            onChange={(val) => setStatus(val as ShiftTemplateStatus)}
          />
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: { borderWidth: 1, padding: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  fieldGroup: { gap: 8 },
  scopeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  scopeText: { flex: 1 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  colorDot: { width: 28, height: 28, borderRadius: 10 },
});
