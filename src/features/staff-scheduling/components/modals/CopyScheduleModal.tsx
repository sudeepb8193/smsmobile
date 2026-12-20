import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSModal } from '@/components/ui';
import type { CopyWeeklySchedulePayload, SchedulingStaffRef } from '../../types';
import { toYmd } from '../../utils';

export interface CopyScheduleModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: CopyWeeklySchedulePayload) => Promise<void>;
  staffList?: SchedulingStaffRef[];
  loading?: boolean;
}

export function CopyScheduleModal(props: CopyScheduleModalProps) {
  if (!props.visible) return null;
  return <CopyScheduleModalBody key="copy-schedule" {...props} />;
}

function CopyScheduleModalBody({
  visible,
  onClose,
  onSubmit,
  staffList = [],
  loading = false,
}: CopyScheduleModalProps) {
  const theme = useSmsTheme();

  const [sourceStaffId, setSourceStaffId] = useState(staffList[0]?.id ?? '');
  const [targetStaffIds, setTargetStaffIds] = useState<string[]>([]);
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(() => new Date());
  const [effectiveTo, setEffectiveTo] = useState<Date | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const eligibleTargets = staffList.filter((s) => s.id !== sourceStaffId);

  const toggleTarget = (id: string) => {
    setTargetStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async () => {
    setFormError(null);
    if (!sourceStaffId) {
      setFormError('Please select a source employee to copy schedule from');
      return;
    }
    if (targetStaffIds.length === 0) {
      setFormError('Please select at least one target employee');
      return;
    }
    if (effectiveTo && toYmd(effectiveTo) < toYmd(effectiveFrom)) {
      setFormError('Effective to date cannot precede effective from date');
      return;
    }

    try {
      await onSubmit({
        sourceStaffId,
        targetStaffIds,
        effectiveFrom: toYmd(effectiveFrom),
        effectiveTo: effectiveTo ? toYmd(effectiveTo) : null,
      });
    } catch {
      // handled by caller toast
    }
  };

  return (
    <SMSModal
      testID="copy-schedule-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Copy Weekly Schedule"
      subtitle="Duplicate active weekly roster to selected team members"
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
            testID="copy-schedule-submit-btn"
            title="Copy Schedule"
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

        <SMSDropdown
          testID="copy-source-staff-select"
          label="Source Employee (Copy From)"
          required
          options={staffList.map((s) => ({
            value: s.id,
            label: `${s.fullName}${s.employeeCode ? ` (${s.employeeCode})` : ''}`,
          }))}
          value={sourceStaffId}
          onChange={(val) => {
            setSourceStaffId(val);
            setTargetStaffIds((prev) => prev.filter((id) => id !== val));
          }}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSDatePicker
              label="Effective From"
              required
              value={effectiveFrom}
              onChange={setEffectiveFrom}
            />
          </View>
          <View style={styles.half}>
            <SMSDatePicker
              label="Effective To (Optional)"
              placeholder="Ongoing"
              value={effectiveTo}
              minDate={effectiveFrom}
              onChange={setEffectiveTo}
            />
          </View>
        </View>

        <View style={styles.targetsHeader}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 12,
              fontWeight: theme.typography.fontWeights.semibold,
            }}
          >
            Target Employees ({targetStaffIds.length} selected) *
          </Text>
          <View style={styles.bulkActions}>
            <Pressable
              testID="copy-select-all-btn"
              onPress={() =>
                setTargetStaffIds(eligibleTargets.map((s) => s.id))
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
            <Text style={{ color: theme.colors.textMuted }}>|</Text>
            <Pressable onPress={() => setTargetStaffIds([])}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Clear
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.listBox}>
          {eligibleTargets.map((s) => {
            const selected = targetStaffIds.includes(s.id);
            return (
              <Pressable
                key={s.id}
                testID={`copy-target-${s.id}`}
                onPress={() => toggleTarget(s.id)}
                style={[
                  styles.targetRow,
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
                ) : (
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {s.employeeCode ?? 'EMP'}
                  </Text>
                )}
              </Pressable>
            );
          })}
          {eligibleTargets.length === 0 ? (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 12,
                textAlign: 'center',
                paddingVertical: 12,
              }}
            >
              No other eligible employees in this branch.
            </Text>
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
  targetsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bulkActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  listBox: { gap: 6 },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    gap: 8,
  },
});
