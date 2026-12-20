import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  CreateEmploymentChangePayload,
  EmploymentChangeReason,
  EmploymentType,
  StaffRecord,
} from '../../types';

const REASON_OPTIONS: { value: EmploymentChangeReason; label: string }[] = [
  { value: 'promotion', label: 'Promotion' },
  { value: 'transfer', label: 'Department Transfer' },
  { value: 'restructure', label: 'Organizational Restructure' },
  { value: 'correction', label: 'Record Correction' },
];

const TYPE_OPTIONS: { value: EmploymentType; label: string }[] = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'intern', label: 'Intern' },
];

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDate(s?: string | null): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface RecordEmploymentChangeModalProps {
  visible: boolean;
  onClose: () => void;
  staff: StaffRecord | null;
  onRecord: (payload: CreateEmploymentChangePayload) => Promise<void> | void;
  loading?: boolean;
}

export function RecordEmploymentChangeModal(
  props: RecordEmploymentChangeModalProps,
) {
  if (!props.visible || !props.staff) return null;
  return (
    <RecordEmploymentChangeModalBody
      key={props.staff.id}
      {...props}
      staff={props.staff}
    />
  );
}

function RecordEmploymentChangeModalBody({
  visible,
  onClose,
  staff,
  onRecord,
  loading = false,
}: RecordEmploymentChangeModalProps & { staff: StaffRecord }) {
  const current = staff.currentEmployment;
  const [changeReason, setChangeReason] =
    useState<EmploymentChangeReason>('promotion');
  const [employmentType, setEmploymentType] = useState<EmploymentType>(
    (current?.employmentType as EmploymentType) ?? 'full_time',
  );
  const [designation, setDesignation] = useState(current?.designation ?? '');
  const [department, setDepartment] = useState(current?.department ?? '');
  const [joiningDate, setJoiningDate] = useState<Date>(
    () => parseDate(current?.joiningDate) ?? new Date(),
  );
  const [effectiveFrom, setEffectiveFrom] = useState<Date>(() => new Date());
  const [confirmationDate, setConfirmationDate] = useState<Date | null>(() =>
    parseDate(current?.confirmationDate),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!designation.trim()) errs.designation = 'Designation is required';
    if (!department.trim()) errs.department = 'Department is required';
    const joinStr = toYmd(joiningDate);
    const confStr = confirmationDate ? toYmd(confirmationDate) : undefined;
    if (confStr && confStr < joinStr) {
      errs.confirmationDate = 'Confirmation date cannot be before joining date';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onRecord({
      designation: designation.trim(),
      department: department.trim(),
      employmentType,
      changeReason,
      joiningDate: joinStr,
      effectiveFrom: toYmd(effectiveFrom),
      confirmationDate: confStr,
    });
  };

  return (
    <SMSModal
      testID="employment-change-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={`Record Employment Change – ${staff.fullName}`}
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
            testID="employment-change-submit-btn"
            title="Record Change"
            variant="primary"
            loading={loading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDropdown
          label="Change Reason"
          required
          options={REASON_OPTIONS}
          value={changeReason}
          onChange={setChangeReason}
        />
        <SMSDropdown
          label="Employment Type"
          required
          options={TYPE_OPTIONS}
          value={employmentType}
          onChange={setEmploymentType}
        />
        <SMSInput
          testID="employment-designation-input"
          label="New / Updated Designation"
          required
          value={designation}
          maxLength={100}
          error={errors.designation}
          onChangeText={(t) => {
            setDesignation(t.slice(0, 100));
            if (errors.designation) setErrors((p) => ({ ...p, designation: '' }));
          }}
        />
        <SMSInput
          testID="employment-department-input"
          label="Department"
          required
          value={department}
          maxLength={100}
          error={errors.department}
          onChangeText={(t) => {
            setDepartment(t.slice(0, 100));
            if (errors.department) setErrors((p) => ({ ...p, department: '' }));
          }}
        />
        <SMSDatePicker
          label="Effective Date"
          required
          value={effectiveFrom}
          onChange={setEffectiveFrom}
        />
        <SMSDatePicker
          label="Joining Date"
          value={joiningDate}
          onChange={setJoiningDate}
        />
        <SMSDatePicker
          label="Confirmation Date (Optional)"
          value={confirmationDate}
          error={errors.confirmationDate}
          onChange={(d) => {
            setConfirmationDate(d);
            if (errors.confirmationDate)
              setErrors((p) => ({ ...p, confirmationDate: '' }));
          }}
        />
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
