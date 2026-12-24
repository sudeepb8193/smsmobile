import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Wrench } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import {
  SMSButton,
  SMSCheckbox,
  SMSInput,
  SMSModal,
  SMSTextarea,
} from '@/components/ui';
import type {
  MaintenanceMutationPayload,
  MaintenanceStatus,
  MaintenanceType,
  ResourceMaintenanceLogRecord,
  ResourceRecord,
} from '../../types';
import {
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_OPTIONS,
  parseIsoDate,
  sanitizeDecimalInput,
  toIsoDateString,
} from '../../utils/resourceHelpers';

export interface MaintenanceLogModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (args: {
    id?: string;
    dto: MaintenanceMutationPayload;
  }) => Promise<unknown>;
  initialData?: ResourceMaintenanceLogRecord | null;
  resources?: readonly ResourceRecord[];
  defaultResourceId?: string;
  loading?: boolean;
}

function MaintenanceLogFormBody({
  initialData,
  resources,
  defaultResourceId,
  loading,
  onSubmit,
  onClose,
}: {
  initialData?: ResourceMaintenanceLogRecord | null;
  resources: readonly ResourceRecord[];
  defaultResourceId: string;
  loading: boolean;
  onSubmit: MaintenanceLogModalProps['onSubmit'];
  onClose: () => void;
}) {
  const theme = useSmsTheme();
  const isEditing = Boolean(initialData?.id);
  const eligibleResources = resources.filter(
    (r) => r.status !== 'retired' || r.id === initialData?.resourceId,
  );

  const [resourceId, setResourceId] = useState(
    initialData?.resourceId ||
      defaultResourceId ||
      eligibleResources[0]?.id ||
      '',
  );
  const [maintenanceType, setMaintenanceType] = useState<MaintenanceType>(
    initialData?.maintenanceType || 'scheduled',
  );
  const [reportedIssue, setReportedIssue] = useState(
    initialData?.reportedIssue || '',
  );
  const [startDate, setStartDate] = useState(
    initialData?.startDate || toIsoDateString(new Date()),
  );
  const [endDate, setEndDate] = useState(initialData?.endDate || '');
  const [costAmount, setCostAmount] = useState(
    initialData?.costAmount !== null && initialData?.costAmount !== undefined
      ? String(initialData.costAmount)
      : '',
  );
  const [vendorName, setVendorName] = useState(initialData?.vendorName || '');
  const [status, setStatus] = useState<MaintenanceStatus>(
    initialData?.status || 'open',
  );
  const [setUnderMaintenance, setSetUnderMaintenance] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  const selectedResource =
    resources.find((r) => r.id === resourceId) || initialData?.resource;

  const handleTypeChange = (val: MaintenanceType) => {
    setMaintenanceType(val);
    if (
      !isEditing &&
      val === 'breakdown' &&
      selectedResource?.status === 'active'
    ) {
      setSetUnderMaintenance(true);
    }
  };

  const handleSubmit = async () => {
    setServerError('');
    const nextErrors: Record<string, string> = {};

    if (!isEditing && !resourceId) {
      nextErrors.resourceId = 'Resource is required';
    }
    if (!startDate) {
      nextErrors.startDate = 'Start date is required';
    }
    if (endDate && startDate && endDate < startDate) {
      nextErrors.endDate = 'End date cannot be earlier than start date';
    }
    if (
      costAmount !== '' &&
      (!/^\d+(\.\d{1,2})?$/.test(costAmount) || Number(costAmount) < 0)
    ) {
      nextErrors.costAmount =
        'Cost must be a valid non-negative amount (e.g. 150.00)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload: MaintenanceMutationPayload = {
      ...(isEditing ? {} : { resourceId }),
      maintenanceType,
      reportedIssue: reportedIssue.trim() || null,
      startDate,
      endDate: endDate || null,
      costAmount:
        costAmount !== '' ? Number(Number(costAmount).toFixed(2)) : null,
      vendorName: vendorName.trim() || null,
      status,
      ...(status !== 'completed' && setUnderMaintenance
        ? { setResourceUnderMaintenance: true }
        : {}),
    };

    try {
      await onSubmit({ id: initialData?.id, dto: payload });
      onClose();
    } catch (err) {
      setServerError(
        normalizeApiError(err).message || 'Failed to save maintenance record',
      );
    }
  };

  return (
    <SMSModal
      testID="maintenance-log-modal"
      visible
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title={isEditing ? 'Edit Maintenance Event' : 'Log Maintenance Event'}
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
            testID="maintenance-submit-btn"
            title={isEditing ? 'Save Changes' : 'Save Maintenance Event'}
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
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {serverError}
            </Text>
          </View>
        ) : null}

        <SMSDropdown
          testID="maintenance-resource-select"
          label="Resource"
          required
          disabled={isEditing}
          options={eligibleResources.map((r) => ({
            value: r.id,
            label: `${r.label} (${r.branch?.name || 'Branch'})`,
          }))}
          value={resourceId}
          onChange={(val) => {
            setResourceId(val);
            setErrors((p) => ({ ...p, resourceId: '' }));
          }}
          error={errors.resourceId || undefined}
        />

        <SMSDropdown<MaintenanceType>
          testID="maintenance-type-select"
          label="Maintenance Type"
          required
          options={MAINTENANCE_TYPE_OPTIONS}
          value={maintenanceType}
          onChange={handleTypeChange}
        />

        <SMSTextarea
          testID="maintenance-issue-input"
          label="Reported Issue / Work Description"
          maxLength={255}
          showCharCount
          placeholder="e.g. Motor failure on spa bed reclines, scheduled annual calibration..."
          value={reportedIssue}
          onChangeText={setReportedIssue}
        />

        <SMSDatePicker
          testID="maintenance-start-date"
          label="Start Date"
          required
          value={parseIsoDate(startDate)}
          onChange={(d) => {
            setStartDate(toIsoDateString(d));
            setErrors((p) => ({ ...p, startDate: '', endDate: '' }));
          }}
          error={errors.startDate || undefined}
        />

        <View style={styles.dateRow}>
          <View style={styles.flex1}>
            <SMSDatePicker
              testID="maintenance-end-date"
              label="End Date (Optional while ongoing)"
              minDate={parseIsoDate(startDate) ?? undefined}
              value={parseIsoDate(endDate)}
              onChange={(d) => {
                setEndDate(toIsoDateString(d));
                setErrors((p) => ({ ...p, endDate: '' }));
              }}
              placeholder="Ongoing if blank"
              error={errors.endDate || undefined}
            />
          </View>
          {endDate ? (
            <SMSButton
              title="Clear"
              variant="ghost"
              size="sm"
              onPress={() => setEndDate('')}
            />
          ) : null}
        </View>

        <SMSInput
          testID="maintenance-cost-input"
          label="Cost Amount"
          keyboardType="decimal-pad"
          maxLength={11}
          placeholder="0.00"
          value={costAmount}
          onChangeText={(val) => {
            setCostAmount(sanitizeDecimalInput(val));
            setErrors((p) => ({ ...p, costAmount: '' }));
          }}
          error={errors.costAmount || undefined}
        />

        <SMSInput
          testID="maintenance-vendor-input"
          label="Vendor / Technician"
          maxLength={150}
          placeholder="e.g. Apex Salon Tech"
          value={vendorName}
          onChangeText={setVendorName}
        />

        <SMSDropdown<MaintenanceStatus>
          testID="maintenance-status-select"
          label="Status"
          required
          options={MAINTENANCE_STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />

        {status !== 'completed' && selectedResource?.status === 'active' ? (
          <View
            style={[
              styles.underMaintCard,
              {
                backgroundColor:
                  maintenanceType === 'breakdown'
                    ? theme.colors.warningSoft
                    : theme.colors.surface,
                borderColor:
                  maintenanceType === 'breakdown'
                    ? theme.colors.warning
                    : theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <View style={styles.underMaintRow}>
              {maintenanceType === 'breakdown' ? (
                <AlertTriangle size={15} color={theme.colors.warning} />
              ) : (
                <Wrench size={15} color={theme.colors.primary} />
              )}
              <View style={styles.flex1}>
                <SMSCheckbox
                  testID="maintenance-set-under-maint-checkbox"
                  checked={setUnderMaintenance}
                  onChange={setSetUnderMaintenance}
                  label={`Set "${selectedResource.label}" status to Under Maintenance`}
                  description="Recommended for breakdowns — temporarily removes this resource from new bookings until repairs finish."
                />
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

export function MaintenanceLogModal({
  visible,
  onClose,
  onSubmit,
  initialData = null,
  resources = [],
  defaultResourceId = '',
  loading = false,
}: MaintenanceLogModalProps) {
  if (!visible) return null;

  return (
    <MaintenanceLogFormBody
      key={`${initialData?.id || 'new'}-${defaultResourceId || ''}`}
      initialData={initialData}
      resources={resources}
      defaultResourceId={defaultResourceId}
      loading={loading}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  errBox: { padding: 10, borderWidth: 1 },
  dateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  underMaintCard: { padding: 12, borderWidth: 1 },
  underMaintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
