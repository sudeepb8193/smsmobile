import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Slash, ThumbsDown, ThumbsUp } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSTimePicker } from '@/components/forms';
import {
  SMSButton,
  SMSCheckbox,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  AvailabilityPreferenceRecord,
  AvailabilityPreferenceType,
  CreateAvailabilityPreferencePayload,
  SchedulingStaffRef,
} from '../../types';
import { fromTimeValue, toTimeValue } from '../../utils';

const WEEKDAY_OPTIONS = [
  { value: 'all', label: 'All Days (General Preference)' },
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
  { value: '0', label: 'Sunday' },
];

export interface PreferenceModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAvailabilityPreferencePayload) => Promise<void>;
  initialData?: AvailabilityPreferenceRecord | null;
  staffId?: string | null;
  staffList?: SchedulingStaffRef[];
  staffName?: string | null;
  loading?: boolean;
}

export function PreferenceModal(props: PreferenceModalProps) {
  if (!props.visible) return null;
  return (
    <PreferenceModalBody
      key={props.initialData?.id ?? props.staffId ?? 'new-pref'}
      {...props}
    />
  );
}

function PreferenceModalBody({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  staffId = null,
  staffList = [],
  staffName = null,
  loading = false,
}: PreferenceModalProps) {
  const theme = useSmsTheme();

  const [selectedStaffId, setSelectedStaffId] = useState(
    initialData?.staffId ?? staffId ?? staffList[0]?.id ?? '',
  );
  const [dayOfWeekVal, setDayOfWeekVal] = useState(
    initialData?.dayOfWeek !== null && initialData?.dayOfWeek !== undefined
      ? String(initialData.dayOfWeek)
      : 'all',
  );
  const [isAllDay, setIsAllDay] = useState(
    !(initialData?.startTime && initialData?.endTime),
  );
  const [startTime, setStartTime] = useState(initialData?.startTime ?? '09:00');
  const [endTime, setEndTime] = useState(initialData?.endTime ?? '17:00');
  const [preferenceType, setPreferenceType] =
    useState<AvailabilityPreferenceType>(
      initialData?.preferenceType ?? 'preferred',
    );
  const [note, setNote] = useState(initialData?.note ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setFormError(null);
    if (!isAllDay) {
      if (!startTime || !endTime) {
        setFormError(
          'Both start and end time are required for time-specific preferences',
        );
        return;
      }
      if (endTime <= startTime) {
        setFormError('End time must be later than start time');
        return;
      }
    }

    try {
      await onSubmit({
        staffId: selectedStaffId || undefined,
        dayOfWeek: dayOfWeekVal === 'all' ? null : Number(dayOfWeekVal),
        startTime: isAllDay ? null : startTime,
        endTime: isAllDay ? null : endTime,
        preferenceType,
        note: note.trim() ? note.trim() : null,
      });
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="preference-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={
        initialData
          ? 'Edit Availability Preference'
          : 'Submit Availability Preference'
      }
      subtitle={staffName ? `For ${staffName}` : undefined}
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
            testID="preference-submit-btn"
            title={initialData ? 'Save Preference' : 'Submit Preference'}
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

        {!initialData && staffList.length > 0 && !staffId ? (
          <SMSDropdown
            label="Employee"
            options={staffList.map((s) => ({
              value: s.id,
              label: `${s.fullName}${s.employeeCode ? ` (${s.employeeCode})` : ''}`,
            }))}
            value={selectedStaffId}
            onChange={setSelectedStaffId}
          />
        ) : null}

        <View style={styles.group}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Preference Type *
          </Text>
          <View style={styles.typeRow}>
            {(
              [
                {
                  key: 'preferred',
                  label: 'Preferred',
                  desc: 'Desire to work',
                  icon: ThumbsUp,
                  color: theme.colors.success,
                  soft: theme.colors.successSoft,
                },
                {
                  key: 'avoid',
                  label: 'Avoid',
                  desc: 'Prefer not',
                  icon: ThumbsDown,
                  color: theme.colors.warning,
                  soft: theme.colors.warningSoft,
                },
                {
                  key: 'unavailable',
                  label: 'Unavailable',
                  desc: 'Hard block',
                  icon: Slash,
                  color: theme.colors.danger,
                  soft: theme.colors.dangerSoft,
                },
              ] as const
            ).map((opt) => {
              const selected = preferenceType === opt.key;
              const Icon = opt.icon;
              return (
                <Pressable
                  key={opt.key}
                  testID={`pref-type-${opt.key}`}
                  onPress={() => setPreferenceType(opt.key)}
                  style={[
                    styles.typeCard,
                    {
                      borderRadius: theme.radius.lg,
                      borderColor: selected ? opt.color : theme.colors.border,
                      backgroundColor: selected
                        ? opt.soft
                        : theme.colors.cardHover,
                    },
                  ]}
                >
                  <Icon size={16} color={opt.color} />
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {opt.label}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <SMSDropdown
          testID="pref-day-select"
          label="Day Scope"
          required
          options={WEEKDAY_OPTIONS}
          value={dayOfWeekVal}
          onChange={setDayOfWeekVal}
        />

        <SMSCheckbox
          testID="pref-all-day-toggle"
          label="Applies to the entire day"
          checked={isAllDay}
          onChange={setIsAllDay}
        />

        {!isAllDay ? (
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
        ) : null}

        <SMSTextarea
          testID="preference-note-input"
          label="Optional Note / Reason"
          placeholder="e.g. Evening college classes on Tuesdays, family commitments..."
          value={note}
          maxLength={255}
          helperText={`${note.length}/255 characters`}
          onChangeText={(t) => setNote(t.slice(0, 255))}
        />

        <View
          style={[
            styles.noticeBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Preferences are advisory: they guide management when building weekly
            rosters and highlight conflicts without replacing formal leave
            requests.
          </Text>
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
  group: { gap: 8 },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    padding: 10,
    borderWidth: 1,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  noticeBox: { borderWidth: 1, padding: 10 },
});
