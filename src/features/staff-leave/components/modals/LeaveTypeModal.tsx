import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSInput,
  SMSModal,
  SMSSwitch,
  SMSTextarea,
} from '@/components/ui';
import type { LeaveTypeRecord, SaveLeaveTypePayload } from '../../types';

export interface LeaveTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (
    arg:
      | SaveLeaveTypePayload
      | { id: string; payload: Partial<SaveLeaveTypePayload> },
  ) => Promise<unknown>;
  isSubmitting?: boolean;
  leaveType?: LeaveTypeRecord | null;
}

export function LeaveTypeModal(props: LeaveTypeModalProps) {
  if (!props.visible) return null;
  return (
    <LeaveTypeModalBody
      key={props.leaveType?.id ?? 'create-leave-type'}
      {...props}
    />
  );
}

function LeaveTypeModalBody({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  leaveType = null,
}: LeaveTypeModalProps) {
  const theme = useSmsTheme();
  const isEditing = Boolean(leaveType?.id);

  const [name, setName] = useState(leaveType?.name ?? '');
  const [code, setCode] = useState(leaveType?.code ?? '');
  const [description, setDescription] = useState(leaveType?.description ?? '');
  const [isPaid, setIsPaid] = useState(Boolean(leaveType?.isPaid ?? true));
  const [accrualMethod, setAccrualMethod] = useState(
    (leaveType?.accrualMethod ?? 'annual_grant').toLowerCase(),
  );
  const [annualEntitlement, setAnnualEntitlement] = useState(
    String(
      leaveType?.annualEntitlementDays ??
        leaveType?.annualEntitlement ??
        '12',
    ),
  );
  const [monthlyAccrualRate, setMonthlyAccrualRate] = useState(
    String(leaveType?.monthlyAccrualDays ?? leaveType?.monthlyAccrualRate ?? '1'),
  );
  const [maxCarryForwardDays, setMaxCarryForwardDays] = useState(
    String(leaveType?.maxCarryForwardDays ?? '5'),
  );
  const [minNoticeDays, setMinNoticeDays] = useState(
    String(leaveType?.minNoticeDays ?? '1'),
  );
  const [isDocumentRequired, setIsDocumentRequired] = useState(
    leaveType?.documentRequiredAfterDays !== null &&
      leaveType?.documentRequiredAfterDays !== undefined
      ? true
      : Boolean(leaveType?.isDocumentRequired),
  );
  const [documentRequiredThreshold, setDocumentRequiredThreshold] = useState(
    String(
      leaveType?.documentRequiredAfterDays ??
        leaveType?.documentRequiredThreshold ??
        '3',
    ),
  );
  const [genderApplicability, setGenderApplicability] = useState(
    (
      leaveType?.applicableGender ??
      leaveType?.genderApplicability ??
      'all'
    ).toLowerCase(),
  );
  const [isActive, setIsActive] = useState(
    leaveType?.status
      ? leaveType.status === 'active'
      : (leaveType?.isActive ?? true),
  );

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');

  const clearError = (field: string) => {
    setErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    if (formError) setFormError('');
  };

  const handleDecimal = (setter: (v: string) => void, field: string) => {
    return (raw: string) => {
      clearError(field);
      let val = raw.replace(/[^0-9.]/g, '');
      const parts = val.split('.');
      if (parts.length > 2) val = `${parts[0]}.${parts.slice(1).join('')}`;
      setter(val.slice(0, 5));
    };
  };

  const handleSubmit = async () => {
    setFormError('');
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) nextErrors.name = 'Leave type name is required';
    if (!code.trim()) nextErrors.code = 'Leave type code is required';

    const annualVal = Number.parseFloat(annualEntitlement);
    if (
      annualEntitlement === '' ||
      Number.isNaN(annualVal) ||
      annualVal < 0 ||
      annualVal > 365
    ) {
      nextErrors.annualEntitlement =
        'Annual entitlement must be between 0 and 365 days';
    }
    if (accrualMethod === 'monthly_accrual') {
      const mVal = Number.parseFloat(monthlyAccrualRate);
      if (
        monthlyAccrualRate === '' ||
        Number.isNaN(mVal) ||
        mVal < 0 ||
        mVal > 31
      ) {
        nextErrors.monthlyAccrualRate =
          'Monthly accrual rate must be between 0 and 31 days';
      }
    }
    const carryVal = Number.parseFloat(maxCarryForwardDays);
    if (
      maxCarryForwardDays === '' ||
      Number.isNaN(carryVal) ||
      carryVal < 0 ||
      carryVal > 365
    ) {
      nextErrors.maxCarryForwardDays =
        'Max carry-forward must be between 0 and 365 days';
    }
    const noticeVal = Number.parseInt(minNoticeDays, 10);
    if (
      minNoticeDays !== '' &&
      (Number.isNaN(noticeVal) || noticeVal < 0 || noticeVal > 365)
    ) {
      nextErrors.minNoticeDays =
        'Minimum notice days must be between 0 and 365 days';
    }
    if (isDocumentRequired) {
      const thresh = Number.parseInt(documentRequiredThreshold, 10);
      if (
        documentRequiredThreshold === '' ||
        Number.isNaN(thresh) ||
        thresh < 1 ||
        thresh > 365
      ) {
        nextErrors.documentRequiredThreshold =
          'Document required threshold must be at least 1 day';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload: SaveLeaveTypePayload = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim() || undefined,
      isPaid,
      accrualMethod,
      annualEntitlementDays: annualVal || 0,
      monthlyAccrualDays:
        accrualMethod === 'monthly_accrual'
          ? Number.parseFloat(monthlyAccrualRate) || 0
          : undefined,
      maxCarryForwardDays: carryVal || 0,
      minNoticeDays: Number.isNaN(noticeVal) ? 0 : noticeVal,
      documentRequiredAfterDays: isDocumentRequired
        ? Number.parseInt(documentRequiredThreshold, 10) || 1
        : undefined,
      applicableGender: genderApplicability,
      colorCode: leaveType?.colorCode ?? '#3b82f6',
      status: isActive ? 'active' : 'inactive',
    };

    try {
      if (isEditing && leaveType?.id) {
        await onSubmit({ id: leaveType.id, payload });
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
            : 'Failed to save leave type policy',
      );
    }
  };

  return (
    <SMSModal
      testID="leave-type-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title={
        isEditing
          ? `Edit Leave Type: ${leaveType?.name ?? ''}`
          : 'Create Leave Type & Policy'
      }
      subtitle="Configure entitlements, accrual rules, and documentation gates"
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
            testID="leave-type-submit-btn"
            title={
              isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Leave Type'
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
          testID="leave-type-name-input"
          label="Leave Type Name"
          required
          placeholder="e.g. Annual Leave, Sick Leave..."
          value={name}
          onChangeText={(txt) => {
            setName(txt);
            clearError('name');
          }}
          error={errors.name}
          maxLength={80}
        />

        <SMSInput
          testID="leave-type-code-input"
          label="Short Code"
          required
          placeholder="e.g. AL, SL, CL..."
          value={code}
          onChangeText={(txt) => {
            setCode(txt.toUpperCase());
            clearError('code');
          }}
          disabled={isEditing}
          autoCapitalize="characters"
          error={errors.code}
          maxLength={20}
        />

        <SMSSwitch
          testID="leave-type-paid-switch"
          label="Paid Leave"
          description={isPaid ? 'Salaried compensation' : 'Unpaid absence'}
          value={isPaid}
          onValueChange={setIsPaid}
        />

        <SMSDropdown
          testID="leave-type-gender-select"
          label="Gender Applicability"
          options={[
            { value: 'all', label: 'All Employees' },
            { value: 'female', label: 'Female Only (e.g. Maternity)' },
            { value: 'male', label: 'Male Only (e.g. Paternity)' },
          ]}
          value={genderApplicability}
          onChange={setGenderApplicability}
        />

        <SMSDropdown
          testID="leave-type-accrual-select"
          label="Accrual Method"
          options={[
            { value: 'annual_grant', label: 'Annual Grant (Start of year)' },
            {
              value: 'monthly_accrual',
              label: 'Monthly Accrual (Every month)',
            },
            { value: 'none', label: 'None (Unpaid / As-needed)' },
          ]}
          value={accrualMethod}
          onChange={setAccrualMethod}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <SMSInput
              testID="leave-type-annual-input"
              label="Annual Days"
              required
              keyboardType="numeric"
              value={annualEntitlement}
              onChangeText={handleDecimal(
                setAnnualEntitlement,
                'annualEntitlement',
              )}
              error={errors.annualEntitlement}
              maxLength={5}
            />
          </View>
          <View style={styles.half}>
            <SMSInput
              testID="leave-type-carry-input"
              label="Max Carry-Forward"
              required
              keyboardType="numeric"
              value={maxCarryForwardDays}
              onChangeText={handleDecimal(
                setMaxCarryForwardDays,
                'maxCarryForwardDays',
              )}
              error={errors.maxCarryForwardDays}
              maxLength={5}
            />
          </View>
        </View>

        {accrualMethod === 'monthly_accrual' ? (
          <SMSInput
            testID="leave-type-monthly-input"
            label="Monthly Accrual Rate (Days/mo)"
            required
            keyboardType="numeric"
            value={monthlyAccrualRate}
            onChangeText={handleDecimal(
              setMonthlyAccrualRate,
              'monthlyAccrualRate',
            )}
            error={errors.monthlyAccrualRate}
            maxLength={5}
          />
        ) : null}

        <SMSInput
          testID="leave-type-notice-input"
          label="Min Advance Notice (Days)"
          keyboardType="numeric"
          value={minNoticeDays}
          onChangeText={(txt) => {
            setMinNoticeDays(txt.replace(/\D/g, '').slice(0, 3));
            clearError('minNoticeDays');
          }}
          error={errors.minNoticeDays}
          maxLength={3}
        />

        <SMSSwitch
          testID="leave-type-doc-switch"
          label="Document Required"
          description="Require medical cert, ticket, or proof"
          value={isDocumentRequired}
          onValueChange={setIsDocumentRequired}
        />

        {isDocumentRequired ? (
          <SMSInput
            testID="leave-type-doc-threshold-input"
            label="Document Threshold (Days >=)"
            required
            keyboardType="numeric"
            value={documentRequiredThreshold}
            onChangeText={(txt) => {
              setDocumentRequiredThreshold(txt.replace(/\D/g, '').slice(0, 3));
              clearError('documentRequiredThreshold');
            }}
            error={errors.documentRequiredThreshold}
            maxLength={3}
          />
        ) : null}

        <SMSTextarea
          testID="leave-type-desc-input"
          label="Policy Description (Optional)"
          placeholder="Describe leave rules or eligibility..."
          value={description}
          onChangeText={setDescription}
          maxLength={255}
          showCharCount
          numberOfLines={2}
        />

        <SMSSwitch
          testID="leave-type-active-switch"
          label="Active Status"
          description="Inactive leave types cannot be selected for new applications"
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
});
