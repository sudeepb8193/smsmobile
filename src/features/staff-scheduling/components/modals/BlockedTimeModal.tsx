import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Building2, Check, Repeat } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown, SMSTimePicker } from '@/components/forms';
import {
  SMSButton,
  SMSCheckbox,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  BlockedTimeReasonCategory,
  BulkCreateBlockedTimePayload,
  CreateBlockedTimePayload,
  SchedulingBranchRef,
  SchedulingStaffRef,
} from '../../types';
import { fromTimeValue, toTimeValue, toYmd } from '../../utils';

const REASON_CATEGORY_OPTIONS: {
  value: BlockedTimeReasonCategory;
  label: string;
}[] = [
  { value: 'training', label: 'Training (Workshops, education)' },
  { value: 'meeting', label: 'Meeting (Branch sync, briefing)' },
  { value: 'personal', label: 'Personal (Appointment, personal break)' },
  { value: 'other', label: 'Other (Salon maintenance, photo shoot)' },
];

export interface BlockedTimeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CreateBlockedTimePayload | BulkCreateBlockedTimePayload,
  ) => Promise<void>;
  staffList?: SchedulingStaffRef[];
  branches?: SchedulingBranchRef[];
  currentBranchId?: string;
  hideBulkToggle?: boolean;
  loading?: boolean;
}

export function BlockedTimeModal(props: BlockedTimeModalProps) {
  if (!props.visible) return null;
  return (
    <BlockedTimeModalBody
      key={`${props.currentBranchId ?? 'branch'}-${props.staffList?.[0]?.id ?? 'staff'}`}
      {...props}
    />
  );
}

function BlockedTimeModalBody({
  visible,
  onClose,
  onSubmit,
  staffList = [],
  branches = [],
  currentBranchId = '',
  hideBulkToggle = false,
  loading = false,
}: BlockedTimeModalProps) {
  const theme = useSmsTheme();

  const [isBulk, setIsBulk] = useState(false);
  const [staffId, setStaffId] = useState(staffList[0]?.id ?? '');
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(
    staffList[0]?.id ? [staffList[0].id] : [],
  );
  const branchId = currentBranchId || branches[0]?.id || '';
  const [blockDate, setBlockDate] = useState<Date>(() => new Date());
  const [startTime, setStartTime] = useState('13:00');
  const [endTime, setEndTime] = useState('15:00');
  const [reasonCategory, setReasonCategory] =
    useState<BlockedTimeReasonCategory>('training');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const branchName =
    branches.find((b) => b.id === branchId)?.name ?? 'Active Branch';

  const toggleStaff = (id: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async () => {
    setFormError(null);
    if (!branchId) {
      setFormError('Branch is required');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be later than start time');
      return;
    }
    if (
      isRecurring &&
      recurrenceEndDate &&
      toYmd(recurrenceEndDate) < toYmd(blockDate)
    ) {
      setFormError('Recurrence end date cannot precede the block start date');
      return;
    }

    try {
      if (isBulk) {
        if (selectedStaffIds.length === 0) {
          setFormError('Please select at least one staff member');
          return;
        }
        await onSubmit({
          staffIds: selectedStaffIds,
          branchId,
          blockDate: toYmd(blockDate),
          startTime,
          endTime,
          reasonCategory,
          note: note.trim() ? note.trim() : null,
          isRecurring,
          recurrenceEndDate:
            isRecurring && recurrenceEndDate
              ? toYmd(recurrenceEndDate)
              : null,
        });
      } else {
        if (!staffId) {
          setFormError('Staff member is required');
          return;
        }
        await onSubmit({
          staffId,
          branchId,
          blockDate: toYmd(blockDate),
          startTime,
          endTime,
          reasonCategory,
          note: note.trim() ? note.trim() : null,
          isRecurring,
          recurrenceEndDate:
            isRecurring && recurrenceEndDate
              ? toYmd(recurrenceEndDate)
              : null,
        });
      }
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="blocked-time-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Block Out Staff Time"
      subtitle="Mark non-bookable intervals for training, meetings, or personal blocks"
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
            testID="blocked-time-submit-btn"
            title="Create Blocked Time"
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

        {!hideBulkToggle && staffList.length > 1 ? (
          <View style={styles.row}>
            <Pressable
              testID="block-mode-single"
              onPress={() => setIsBulk(false)}
              style={[
                styles.modeBtn,
                {
                  borderRadius: theme.radius.md,
                  borderColor: !isBulk
                    ? theme.colors.primary
                    : theme.colors.border,
                  backgroundColor: !isBulk
                    ? theme.colors.primary
                    : theme.colors.cardHover,
                },
              ]}
            >
              <Text
                style={{
                  color: !isBulk
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Single Staff
              </Text>
            </Pressable>
            <Pressable
              testID="block-mode-bulk"
              onPress={() => setIsBulk(true)}
              style={[
                styles.modeBtn,
                {
                  borderRadius: theme.radius.md,
                  borderColor: isBulk
                    ? theme.colors.primary
                    : theme.colors.border,
                  backgroundColor: isBulk
                    ? theme.colors.primary
                    : theme.colors.cardHover,
                },
              ]}
            >
              <Text
                style={{
                  color: isBulk
                    ? theme.colors.onPrimary
                    : theme.colors.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Bulk Team Block
              </Text>
            </Pressable>
          </View>
        ) : null}

        {!isBulk ? (
          <SMSDropdown
            testID="block-staff-select"
            label="Employee"
            required
            options={staffList.map((s) => ({
              value: s.id,
              label: `${s.fullName}${s.employeeCode ? ` (${s.employeeCode})` : ''}`,
            }))}
            value={staffId}
            onChange={setStaffId}
          />
        ) : (
          <View style={styles.group}>
            <View style={styles.bulkHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                Team Members ({selectedStaffIds.length} selected)
              </Text>
              <View style={styles.bulkLinks}>
                <Pressable
                  onPress={() =>
                    setSelectedStaffIds(staffList.map((s) => s.id))
                  }
                >
                  <Text
                    style={{
                      color: theme.colors.primary,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    Select All
                  </Text>
                </Pressable>
                <Pressable onPress={() => setSelectedStaffIds([])}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Clear
                  </Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.staffChecklist}>
              {staffList.map((s) => {
                const selected = selectedStaffIds.includes(s.id);
                return (
                  <Pressable
                    key={s.id}
                    testID={`block-bulk-staff-${s.id}`}
                    onPress={() => toggleStaff(s.id)}
                    style={[
                      styles.staffCheckRow,
                      {
                        borderRadius: theme.radius.md,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.cardHover,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: selected ? '700' : '500',
                        flex: 1,
                      }}
                    >
                      {s.fullName}
                    </Text>
                    {selected ? (
                      <Check size={15} color={theme.colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <View
          style={[
            styles.branchBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Building2 size={14} color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textPrimary, fontSize: 12 }}>
            Branch: {branchName}
          </Text>
        </View>

        <SMSDatePicker
          testID="block-date-picker"
          label="Date"
          required
          value={blockDate}
          onChange={setBlockDate}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSTimePicker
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
              label="End Time"
              required
              startHour={0}
              endHour={23}
              value={toTimeValue(endTime)}
              onChange={(v) => setEndTime(fromTimeValue(v))}
            />
          </View>
        </View>

        <SMSDropdown
          testID="block-category-select"
          label="Category"
          required
          options={REASON_CATEGORY_OPTIONS}
          value={reasonCategory}
          onChange={(v) => setReasonCategory(v as BlockedTimeReasonCategory)}
        />

        <SMSTextarea
          testID="block-note-input"
          label="Internal Note / Detail"
          placeholder="e.g. L'Oréal Colour Masterclass session, all-hands sync..."
          value={note}
          maxLength={255}
          helperText={`${note.length}/255 characters`}
          onChangeText={(t) => setNote(t.slice(0, 255))}
        />

        <View
          style={[
            styles.recurBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.recurRow}>
            <Repeat size={14} color={theme.colors.primary} />
            <View style={styles.half}>
              <SMSCheckbox
                testID="block-recurring-toggle"
                label="Recur weekly on this day"
                checked={isRecurring}
                onChange={setIsRecurring}
              />
            </View>
          </View>

          {isRecurring ? (
            <SMSDatePicker
              label="Recurrence End Date (Optional)"
              placeholder="Indefinite / Select date"
              value={recurrenceEndDate}
              minDate={blockDate}
              onChange={setRecurrenceEndDate}
            />
          ) : null}
        </View>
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
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: 1,
  },
  group: { gap: 8 },
  bulkHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bulkLinks: { flexDirection: 'row', gap: 12 },
  staffChecklist: { gap: 6 },
  staffCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
  },
  branchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderWidth: 1,
  },
  recurBox: { borderWidth: 1, padding: 10, gap: 10 },
  recurRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
