import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import type {
  BlackoutPeriodRecord,
  LeaveBranchRef,
  LeaveTypeRecord,
  SaveBlackoutPayload,
} from '../../types';
import { parseYmd, toYmd } from '../../utils';

export interface BlackoutPeriodModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    arg:
      | SaveBlackoutPayload
      | { id: string; payload: Partial<SaveBlackoutPayload> },
  ) => Promise<unknown>;
  isSubmitting?: boolean;
  blackoutPeriod?: BlackoutPeriodRecord | null;
  branches?: LeaveBranchRef[];
  leaveTypes?: LeaveTypeRecord[];
}

export function BlackoutPeriodModal(props: BlackoutPeriodModalProps) {
  if (!props.visible) return null;
  return (
    <BlackoutPeriodModalBody
      key={props.blackoutPeriod?.id ?? 'create-blackout'}
      {...props}
    />
  );
}

function BlackoutPeriodModalBody({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  blackoutPeriod = null,
  branches = [],
  leaveTypes = [],
}: BlackoutPeriodModalProps) {
  const theme = useSmsTheme();
  const isEditing = Boolean(blackoutPeriod?.id);

  const [name, setName] = useState(blackoutPeriod?.name ?? '');
  const [startDate, setStartDate] = useState(
    blackoutPeriod?.startDate
      ? blackoutPeriod.startDate.slice(0, 10)
      : toYmd(new Date()),
  );
  const [endDate, setEndDate] = useState(
    blackoutPeriod?.endDate
      ? blackoutPeriod.endDate.slice(0, 10)
      : toYmd(new Date()),
  );
  const [restrictionType, setRestrictionType] = useState(
    (blackoutPeriod?.restrictionType ?? 'block_all').toLowerCase(),
  );
  const [maxAllowedPercentage, setMaxAllowedPercentage] = useState(
    String(
      blackoutPeriod?.maxPercentageStaffOnLeave ??
        blackoutPeriod?.maxAllowedLeavePercentage ??
        '20',
    ),
  );
  const [applicableBranchIds, setApplicableBranchIds] = useState<string[]>(
    blackoutPeriod?.applicableBranchIds ?? [],
  );
  const [exemptLeaveTypeIds, setExemptLeaveTypeIds] = useState<string[]>(
    blackoutPeriod?.exemptLeaveTypeIds ?? [],
  );
  const [notes, setNotes] = useState(
    blackoutPeriod?.reason ?? blackoutPeriod?.notes ?? '',
  );
  const [isActive, setIsActive] = useState(blackoutPeriod?.isActive ?? true);

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');

  const clearError = (field: string) => {
    setErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    if (formError) setFormError('');
  };

  const toggleBranch = (branchId: string) => {
    setApplicableBranchIds((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId],
    );
  };

  const toggleExempt = (typeId: string) => {
    setExemptLeaveTypeIds((prev) =>
      prev.includes(typeId)
        ? prev.filter((id) => id !== typeId)
        : [...prev, typeId],
    );
  };

  const handleSubmit = async () => {
    setFormError('');
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) nextErrors.name = 'Blackout period name is required';
    if (!startDate) nextErrors.startDate = 'Start date is required';
    if (!endDate) {
      nextErrors.endDate = 'End date is required';
    } else if (endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than start date';
    }
    if (restrictionType === 'limit_percentage') {
      const pct = Number.parseFloat(maxAllowedPercentage);
      if (
        maxAllowedPercentage === '' ||
        Number.isNaN(pct) ||
        pct < 1 ||
        pct > 100
      ) {
        nextErrors.maxAllowedPercentage =
          'Maximum permitted leave percentage must be between 1 and 100%';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const pctNum =
      restrictionType === 'limit_percentage'
        ? Number.parseFloat(maxAllowedPercentage) || 0
        : undefined;

    const payload: SaveBlackoutPayload = {
      name: name.trim(),
      startDate,
      endDate,
      restrictionType,
      maxAllowedLeavePercentage: pctNum,
      maxPercentageStaffOnLeave: pctNum,
      branchId:
        applicableBranchIds.length === 1 ? applicableBranchIds[0] : undefined,
      applicableBranchIds:
        applicableBranchIds.length > 0 ? applicableBranchIds : undefined,
      exemptLeaveTypeIds:
        exemptLeaveTypeIds.length > 0 ? exemptLeaveTypeIds : undefined,
      reason: notes.trim() || undefined,
      notes: notes.trim() || undefined,
      isActive,
    };

    try {
      if (isEditing && blackoutPeriod?.id) {
        await onSubmit({ id: blackoutPeriod.id, payload });
      } else {
        await onSubmit(payload);
      }
      onClose();
    } catch (err) {
      setFormError(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to save blackout period',
      );
    }
  };

  return (
    <SMSModal
      testID="blackout-period-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title={
        isEditing
          ? `Edit Blackout: ${blackoutPeriod?.name ?? ''}`
          : 'Create Blackout Period'
      }
      subtitle="Safeguard salon staffing levels during festive peaks and rush windows"
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={isSubmitting}
            style={styles.btn}
          />
          <SMSButton
            testID="blackout-submit-btn"
            title={
              isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Blackout'
            }
            variant="primary"
            loading={isSubmitting}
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
            <AlertCircle size={15} color={theme.colors.danger} />
            <Text style={{ color: theme.colors.danger, fontSize: 12, flex: 1 }}>
              {formError}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="blackout-name-input"
          label="Blackout Event / Period Name"
          required
          placeholder="e.g. Diwali Peak Week, Christmas Rush..."
          value={name}
          onChangeText={(txt) => {
            setName(txt);
            clearError('name');
          }}
          error={errors.name}
          maxLength={120}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSDatePicker
              testID="blackout-start-date"
              label="Start Date"
              required
              value={parseYmd(startDate)}
              error={errors.startDate}
              onChange={(d) => {
                setStartDate(toYmd(d));
                clearError('startDate');
              }}
            />
          </View>
          <View style={styles.half}>
            <SMSDatePicker
              testID="blackout-end-date"
              label="End Date"
              required
              value={parseYmd(endDate)}
              minDate={parseYmd(startDate)}
              error={errors.endDate}
              onChange={(d) => {
                setEndDate(toYmd(d));
                clearError('endDate');
              }}
            />
          </View>
        </View>

        <SMSDropdown
          testID="blackout-restriction-select"
          label="Restriction Severity"
          options={[
            {
              value: 'block_all',
              label: 'Block All Leaves (0% permitted)',
            },
            {
              value: 'limit_percentage',
              label: 'Limit Percentage (Cap % concurrently on leave)',
            },
          ]}
          value={restrictionType}
          onChange={setRestrictionType}
        />

        {restrictionType === 'limit_percentage' ? (
          <SMSInput
            testID="blackout-percentage-input"
            label="Maximum Permitted Leave (%)"
            required
            keyboardType="numeric"
            value={maxAllowedPercentage}
            onChangeText={(txt) => {
              setMaxAllowedPercentage(txt.replace(/\D/g, '').slice(0, 3));
              clearError('maxAllowedPercentage');
            }}
            error={errors.maxAllowedPercentage}
            placeholder="1 - 100"
            maxLength={3}
          />
        ) : null}

        {branches.length > 0 ? (
          <View style={styles.chipSection}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Applicable Branches (
              {applicableBranchIds.length === 0
                ? 'All Branches'
                : `${applicableBranchIds.length} Selected`}
              )
            </Text>
            <View style={styles.chipsWrap}>
              {branches.map((b) => {
                const selected = applicableBranchIds.includes(b.id);
                return (
                  <Pressable
                    key={b.id}
                    testID={`blackout-branch-chip-${b.id}`}
                    onPress={() => toggleBranch(b.id)}
                    style={[
                      styles.chip,
                      {
                        borderRadius: theme.radius.pill,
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
                        color: selected
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                        fontSize: 11,
                        fontWeight: selected ? '700' : '500',
                      }}
                    >
                      {b.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {leaveTypes.length > 0 ? (
          <View style={styles.chipSection}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              Exempt Leave Types (Emergency Bypass)
            </Text>
            <View style={styles.chipsWrap}>
              {leaveTypes.map((lt) => {
                const selected = exemptLeaveTypeIds.includes(lt.id);
                return (
                  <Pressable
                    key={lt.id}
                    testID={`blackout-exempt-chip-${lt.id}`}
                    onPress={() => toggleExempt(lt.id)}
                    style={[
                      styles.chip,
                      {
                        borderRadius: theme.radius.pill,
                        borderColor: selected
                          ? theme.colors.success
                          : theme.colors.borderSubtle,
                        backgroundColor: selected
                          ? theme.colors.successSoft
                          : theme.colors.cardHover,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected
                          ? theme.colors.success
                          : theme.colors.textSecondary,
                        fontSize: 11,
                        fontWeight: selected ? '700' : '500',
                      }}
                    >
                      {lt.name} ({lt.code})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <SMSTextarea
          testID="blackout-notes-input"
          label="Internal Notes (Optional)"
          placeholder="Operational guidelines during blackout..."
          value={notes}
          onChangeText={setNotes}
          maxLength={255}
          showCharCount
          numberOfLines={2}
        />

        <SMSSwitch
          testID="blackout-active-switch"
          label="Active Blackout"
          description="Inactive windows will not restrict leave requests"
          value={isActive}
          onValueChange={setIsActive}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  chipSection: { gap: 6 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
