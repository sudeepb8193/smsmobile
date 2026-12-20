import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Clock,
  Upload,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { isSmsApiError } from '@/lib/api/errors';
import { uploadMedia } from '@/lib/media/mediaService';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCheckbox,
  SMSInput,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  ApplyLeavePayload,
  LeaveBalanceRecord,
  LeaveStaffRef,
  LeaveTypeRecord,
} from '../../types';
import { getStaffDisplayName, parseYmd, toYmd } from '../../utils';

export interface ApplyLeaveModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: ApplyLeavePayload) => Promise<unknown>;
  isSubmitting?: boolean;
  leaveTypes?: LeaveTypeRecord[];
  staffList?: LeaveStaffRef[];
  balances?: LeaveBalanceRecord[];
  isManager?: boolean;
  currentStaffId?: string;
}

export function ApplyLeaveModal(props: ApplyLeaveModalProps) {
  if (!props.visible) return null;
  return (
    <ApplyLeaveModalBody
      key={`apply-leave-${props.currentStaffId || 'self'}-${props.isManager ? 'mgr' : 'self'}`}
      {...props}
    />
  );
}

function ApplyLeaveModalBody({
  visible,
  onClose,
  onSubmit,
  isSubmitting = false,
  leaveTypes = [],
  staffList = [],
  balances = [],
  isManager = false,
  currentStaffId = '',
}: ApplyLeaveModalProps) {
  const theme = useSmsTheme();

  const [selectedStaffId, setSelectedStaffId] = useState(currentStaffId);
  const [selectedLeaveTypeId, setSelectedLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState<string>(() => toYmd(new Date()));
  const [endDate, setEndDate] = useState<string>(() => toYmd(new Date()));
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDayPeriod, setHalfDayPeriod] = useState<'morning' | 'afternoon'>(
    'morning',
  );
  const [reason, setReason] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [coveringStaffId, setCoveringStaffId] = useState('');
  const [supportingDocUrl, setSupportingDocUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState('');

  const clearError = (field: string) => {
    setErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
    if (formError) setFormError('');
  };

  const selectedLeaveType = useMemo(
    () => leaveTypes.find((lt) => lt.id === selectedLeaveTypeId) ?? null,
    [leaveTypes, selectedLeaveTypeId],
  );

  const relevantBalance = useMemo(() => {
    if (!selectedLeaveTypeId) return null;
    return (
      balances.find(
        (b) =>
          b.leaveTypeId === selectedLeaveTypeId &&
          (!selectedStaffId || b.staffId === selectedStaffId),
      ) ?? null
    );
  }, [balances, selectedLeaveTypeId, selectedStaffId]);

  const availableDays = relevantBalance
    ? Number(
        relevantBalance.availableDays ??
          relevantBalance.closingBalanceDays ??
          0,
      )
    : 0;

  const calculatedDuration = useMemo(() => {
    if (!startDate) return 0;
    if (isHalfDay) return 0.5;
    if (!endDate) return 1;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return 0;
    }
    return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  }, [startDate, endDate, isHalfDay]);

  const noticeWarning = useMemo(() => {
    if (!startDate || !selectedLeaveType?.minNoticeDays) return null;
    const start = new Date(startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((start.getTime() - today.getTime()) / 86_400_000);
    if (diffDays < selectedLeaveType.minNoticeDays) {
      return `Policy requires at least ${selectedLeaveType.minNoticeDays} day(s) advance notice. You are applying with ${Math.max(0, diffDays)} day(s) notice.`;
    }
    return null;
  }, [startDate, selectedLeaveType]);

  const isDocumentMandatory = useMemo(() => {
    if (!selectedLeaveType) return false;
    const isReq =
      selectedLeaveType.documentRequiredAfterDays !== null &&
      selectedLeaveType.documentRequiredAfterDays !== undefined
        ? true
        : Boolean(selectedLeaveType.isDocumentRequired);
    if (!isReq) return false;
    const threshold = Number(
      selectedLeaveType.documentRequiredAfterDays ??
        selectedLeaveType.documentRequiredThreshold ??
        1,
    );
    return calculatedDuration >= threshold;
  }, [selectedLeaveType, calculatedDuration]);

  const isShortfall = Boolean(
    relevantBalance && calculatedDuration > availableDays,
  );

  const handlePickDocument = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setFormError('Photo library permission is required to upload evidence.');
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets[0]) return;

      const asset = picked.assets[0];
      setUploadingDoc(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: asset.fileName ?? `leave-doc-${Date.now()}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        },
        'leave',
      );
      setSupportingDocUrl(uploaded.url || uploaded.fileUrl);
      clearError('supportingDocUrl');
    } catch (err) {
      setFormError(
        isSmsApiError(err) ? err.message : 'Failed to upload supporting file.',
      );
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleSubmit = async () => {
    setFormError('');
    const nextErrors: Record<string, string> = {};

    if (isManager && !selectedStaffId) {
      nextErrors.staffId = 'Please select an employee';
    }
    if (!selectedLeaveTypeId) {
      nextErrors.leaveTypeId = 'Please select a leave category';
    }
    if (!startDate) {
      nextErrors.startDate = 'Please select a start date';
    }
    if (!isHalfDay && !endDate) {
      nextErrors.endDate = 'Please select an end date';
    } else if (!isHalfDay && endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than start date';
    }
    if (!reason.trim() || reason.trim().length < 3) {
      nextErrors.reason = 'Reason for leave must be at least 3 characters';
    }
    const docThreshold =
      selectedLeaveType?.documentRequiredAfterDays ??
      selectedLeaveType?.documentRequiredThreshold ??
      1;
    if (isDocumentMandatory && !supportingDocUrl.trim()) {
      nextErrors.supportingDocUrl = `Supporting document is mandatory for requests of ${docThreshold} or more days.`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        staffId: isManager ? selectedStaffId : undefined,
        leaveTypeId: selectedLeaveTypeId,
        startDate,
        endDate: isHalfDay ? startDate : endDate,
        isHalfDay,
        halfDayPeriod: isHalfDay ? halfDayPeriod : undefined,
        reason: reason.trim(),
        emergencyContactPhone: emergencyPhone.trim() || undefined,
        coveringStaffId: coveringStaffId || undefined,
        supportingDocumentUrl: supportingDocUrl.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setFormError(
        isSmsApiError(err)
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Failed to submit leave request',
      );
    }
  };

  const activeTypes = leaveTypes.filter((lt) =>
    lt.status ? lt.status === 'active' : (lt.isActive ?? true),
  );

  return (
    <SMSModal
      testID="apply-leave-modal"
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      dismissOnBackdropPress={!isSubmitting}
      title={isManager ? 'Apply Leave for Employee' : 'Apply for Leave'}
      subtitle="Submit a scheduled leave request with automatic duration calculation"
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
            testID="apply-leave-submit-btn"
            title={isSubmitting ? 'Submitting...' : 'Submit Leave Request'}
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

        {isManager ? (
          <SMSDropdown
            testID="apply-leave-staff-select"
            label="Select Employee"
            required
            searchable
            placeholder="Choose employee..."
            options={staffList.map((s) => ({
              value: s.id,
              label: `${getStaffDisplayName(s)} (${s.employeeCode || s.id.slice(0, 8)})`,
            }))}
            value={selectedStaffId}
            onChange={(val) => {
              setSelectedStaffId(val);
              clearError('staffId');
            }}
            error={errors.staffId}
          />
        ) : null}

        <SMSDropdown
          testID="apply-leave-type-select"
          label="Leave Type"
          required
          placeholder="Choose leave category..."
          options={activeTypes.map((lt) => ({
            value: lt.id,
            label: `${lt.name} (${lt.code}) - ${lt.isPaid ? 'Paid' : 'Unpaid'}`,
          }))}
          value={selectedLeaveTypeId}
          onChange={(val) => {
            setSelectedLeaveTypeId(val);
            clearError('leaveTypeId');
          }}
          error={errors.leaveTypeId}
        />

        <View
          style={[
            styles.balanceBanner,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <View style={styles.rowCenter}>
            <Clock size={14} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              Available Balance:
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 13,
              fontWeight: '700',
            }}
          >
            {relevantBalance ? `${availableDays} days` : 'Select type'}
          </Text>
        </View>

        <View
          style={[
            styles.scheduleBox,
            {
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.scheduleTop}>
            <View style={styles.rowCenter}>
              <Calendar size={14} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                SCHEDULE &amp; DURATION
              </Text>
            </View>
            <SMSCheckbox
              testID="apply-leave-halfday-checkbox"
              label="Half Day"
              checked={isHalfDay}
              onChange={(checked) => {
                setIsHalfDay(checked);
                if (checked && startDate) {
                  setEndDate(startDate);
                  clearError('endDate');
                }
              }}
            />
          </View>

          <SMSDatePicker
            testID="apply-leave-start-date"
            label="Start Date"
            required
            value={parseYmd(startDate)}
            error={errors.startDate}
            onChange={(d) => {
              const next = toYmd(d);
              setStartDate(next);
              clearError('startDate');
              if (isHalfDay || !endDate) {
                setEndDate(next);
                clearError('endDate');
              }
            }}
          />

          {!isHalfDay ? (
            <SMSDatePicker
              testID="apply-leave-end-date"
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
          ) : (
            <View style={styles.halfSessionWrap}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: '600',
                }}
              >
                Half Day Session
              </Text>
              <View style={styles.halfBtns}>
                <Pressable
                  testID="apply-leave-session-morning"
                  onPress={() => setHalfDayPeriod('morning')}
                  style={[
                    styles.sessionBtn,
                    {
                      borderRadius: theme.radius.md,
                      borderColor:
                        halfDayPeriod === 'morning'
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                      backgroundColor:
                        halfDayPeriod === 'morning'
                          ? theme.colors.primarySoft
                          : theme.colors.cardHover,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        halfDayPeriod === 'morning'
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    First Half (Morning)
                  </Text>
                </Pressable>
                <Pressable
                  testID="apply-leave-session-afternoon"
                  onPress={() => setHalfDayPeriod('afternoon')}
                  style={[
                    styles.sessionBtn,
                    {
                      borderRadius: theme.radius.md,
                      borderColor:
                        halfDayPeriod === 'afternoon'
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                      backgroundColor:
                        halfDayPeriod === 'afternoon'
                          ? theme.colors.primarySoft
                          : theme.colors.cardHover,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        halfDayPeriod === 'afternoon'
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    Second Half (Afternoon)
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={styles.durationFooter}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Estimated duration:{' '}
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                {calculatedDuration} {calculatedDuration === 1 ? 'day' : 'days'}
              </Text>
            </Text>
            {isShortfall ? (
              <SMSBadge
                label={`Shortfall (${availableDays}d avail)`}
                variant="warning"
                size="sm"
              />
            ) : null}
          </View>
        </View>

        {noticeWarning ? (
          <View
            style={[
              styles.warnBox,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <AlertTriangle size={15} color={theme.colors.warning} />
            <Text style={{ color: theme.colors.textPrimary, fontSize: 12, flex: 1 }}>
              {noticeWarning}
            </Text>
          </View>
        ) : null}

        <SMSTextarea
          testID="apply-leave-reason-input"
          label="Reason for Leave"
          required
          placeholder="Please detail the reason for requesting leave (min 3 characters)..."
          value={reason}
          onChangeText={(txt) => {
            setReason(txt);
            clearError('reason');
          }}
          error={errors.reason}
          maxLength={255}
          showCharCount
          numberOfLines={3}
        />

        <View style={styles.docSection}>
          <SMSInput
            testID="apply-leave-doc-input"
            label={
              isDocumentMandatory
                ? 'Supporting Document URL (Required)'
                : 'Supporting Document URL (Optional)'
            }
            placeholder="Upload image below or paste https://..."
            value={supportingDocUrl}
            onChangeText={(txt) => {
              setSupportingDocUrl(txt);
              clearError('supportingDocUrl');
            }}
            error={errors.supportingDocUrl}
            autoCapitalize="none"
            maxLength={500}
          />
          <SMSButton
            testID="apply-leave-upload-doc-btn"
            title={uploadingDoc ? 'Uploading...' : 'Upload Medical / Official Photo'}
            variant="outline"
            size="sm"
            loading={uploadingDoc}
            leftIcon={<Upload size={14} color={theme.colors.primary} />}
            onPress={() => void handlePickDocument()}
          />
        </View>

        <SMSDropdown
          testID="apply-leave-covering-select"
          label="Covering Colleague (Optional)"
          placeholder="Select colleague covering duties..."
          options={[
            { value: '', label: 'None specified' },
            ...staffList
              .filter((s) => s.id !== selectedStaffId)
              .map((s) => ({
                value: s.id,
                label: getStaffDisplayName(s),
              })),
          ]}
          value={coveringStaffId}
          onChange={setCoveringStaffId}
        />

        <SMSInput
          testID="apply-leave-phone-input"
          label="Emergency Contact Phone (Optional)"
          placeholder="+1 (555) 000-0000"
          keyboardType="phone-pad"
          value={emergencyPhone}
          onChangeText={setEmergencyPhone}
          maxLength={20}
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
  warnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 10,
    gap: 8,
  },
  balanceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
  },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scheduleBox: { borderWidth: 1, padding: 12, gap: 10 },
  scheduleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  halfSessionWrap: { gap: 6 },
  halfBtns: { flexDirection: 'row', gap: 8 },
  sessionBtn: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  durationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  docSection: { gap: 6 },
});
