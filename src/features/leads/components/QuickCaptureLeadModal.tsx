import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, ExternalLink, UserCheck } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  SMSButton,
  SMSCheckbox,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import { SMSDropdown, type SMSDropdownOption } from '@/components/forms';
import { normalizeApiError } from '@/lib/api/errors';
import {
  useLeadCustomerMatch,
  useLeadLookups,
  useLeadMutations,
} from '../hooks/useLeads';
import type {
  CreateLeadPayload,
  LeadDetailRecord,
  LeadRecord,
  LeadSource,
  UpdateLeadPayload,
} from '../types';
import { LEAD_SOURCE_OPTIONS } from '../utils/leadConstants';

export interface QuickCaptureLeadModalProps {
  visible: boolean;
  onClose: () => void;
  orgId?: string | null;
  defaultBranchId?: string | null;
  leadToEdit?: LeadRecord | LeadDetailRecord | null;
  onOpenCustomer?: (customerId: string) => void;
  onSuccess?: (savedLead: LeadRecord) => void;
}

export function QuickCaptureLeadModal({
  visible,
  onClose,
  orgId,
  defaultBranchId,
  leadToEdit,
  onOpenCustomer,
  onSuccess,
}: QuickCaptureLeadModalProps) {
  if (!visible) return null;

  return (
    <QuickCaptureLeadModalBody
      key={`${leadToEdit?.id ?? 'new'}-${defaultBranchId ?? 'all'}`}
      visible={visible}
      onClose={onClose}
      orgId={orgId}
      defaultBranchId={defaultBranchId}
      leadToEdit={leadToEdit}
      onOpenCustomer={onOpenCustomer}
      onSuccess={onSuccess}
    />
  );
}

function QuickCaptureLeadModalBody({
  visible,
  onClose,
  orgId,
  defaultBranchId,
  leadToEdit,
  onOpenCustomer,
  onSuccess,
}: QuickCaptureLeadModalProps) {
  const theme = useSmsTheme();
  const isEdit = Boolean(leadToEdit?.id);

  const [fullName, setFullName] = useState(leadToEdit?.fullName ?? '');
  const [phoneCountryCode, setPhoneCountryCode] = useState(
    leadToEdit?.phoneCountryCode || '+91',
  );
  const [phoneNumber, setPhoneNumber] = useState(leadToEdit?.phoneNumber ?? '');
  const [email, setEmail] = useState(leadToEdit?.email ?? '');
  const [leadSource, setLeadSource] = useState<string>(
    leadToEdit?.leadSource || 'walk_in',
  );
  const [sourceDetail, setSourceDetail] = useState(
    leadToEdit?.sourceDetail ?? '',
  );
  const [branchId, setBranchId] = useState(
    leadToEdit?.branchId ?? leadToEdit?.branch?.id ?? defaultBranchId ?? '',
  );
  const [interestedServiceId, setInterestedServiceId] = useState(
    leadToEdit?.interestedServiceId ?? leadToEdit?.interestedService?.id ?? '',
  );
  const [assignedStaffId, setAssignedStaffId] = useState(
    leadToEdit?.activeAssignment?.staffId ?? '',
  );
  const [confirmCrossBranch, setConfirmCrossBranch] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [debouncedQuery, setDebouncedQuery] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
  });

  useEffect(() => {
    if (isEdit) return;
    const handle = setTimeout(() => {
      setDebouncedQuery({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email.trim(),
      });
    }, 350);
    return () => clearTimeout(handle);
  }, [isEdit, fullName, phoneNumber, email]);

  const shouldCheckMatches =
    !isEdit &&
    Boolean(orgId) &&
    (debouncedQuery.phoneNumber.length >= 4 ||
      debouncedQuery.email.includes('@'));

  const { data: matchData } = useLeadCustomerMatch(
    {
      phoneCountryCode: phoneCountryCode || undefined,
      phoneNumber: debouncedQuery.phoneNumber || undefined,
      email: debouncedQuery.email || undefined,
      branchId: branchId || undefined,
    },
    shouldCheckMatches,
    orgId,
  );

  const { branches, services, staff } = useLeadLookups(
    branchId || undefined,
    orgId,
  );
  const { createLead, updateLead } = useLeadMutations(orgId);

  const branchOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'Unassigned Branch', value: '' },
      ...branches.map((b) => ({
        label: b.code ? `${b.name} (${b.code})` : b.name,
        value: b.id,
      })),
    ],
    [branches],
  );

  const serviceOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'No specific service', value: '' },
      ...services.map((s) => ({
        label: s.name,
        value: s.id,
      })),
    ],
    [services],
  );

  const staffOptions = useMemo<SMSDropdownOption<string>[]>(
    () => [
      { label: 'Leave Unassigned / Auto-Assign', value: '' },
      ...staff.map((st) => ({
        label: st.fullName,
        value: st.id,
        description:
          st.homeBranchName || st.employeeCode || undefined,
      })),
    ],
    [staff],
  );

  const selectedStaffObj = useMemo(
    () => staff.find((st) => st.id === assignedStaffId) ?? null,
    [staff, assignedStaffId],
  );

  const isCrossBranch = useMemo(() => {
    if (!assignedStaffId || !branchId || !selectedStaffObj) return false;
    if (!selectedStaffObj.branchIds || selectedStaffObj.branchIds.length === 0) {
      return false;
    }
    return !selectedStaffObj.branchIds.includes(branchId);
  }, [assignedStaffId, branchId, selectedStaffObj]);

  const exactMatches = shouldCheckMatches
    ? (matchData?.exactMatches ?? [])
    : [];
  const fuzzyWarnings = shouldCheckMatches
    ? (matchData?.fuzzyPhoneWarnings ?? [])
    : [];

  const handleSubmit = async () => {
    setErrorMsg(null);
    const cleanName = fullName.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanEmail = email.trim();

    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Please enter the lead full name (minimum 2 characters).');
      return;
    }
    if (!leadSource) {
      setErrorMsg('Please select a lead source.');
      return;
    }

    if (isEdit && leadToEdit) {
      const updatePayload: UpdateLeadPayload = {
        fullName: cleanName,
        phoneCountryCode: cleanPhone ? phoneCountryCode.trim() : null,
        phoneNumber: cleanPhone || null,
        email: cleanEmail || null,
        leadSource: leadSource as LeadSource,
        sourceDetail: sourceDetail.trim() || null,
        branchId: branchId || null,
        interestedServiceId: interestedServiceId || null,
      };
      try {
        const updated = await updateLead.mutateAsync({
          id: leadToEdit.id,
          payload: updatePayload,
        });
        onSuccess?.(updated);
        onClose();
      } catch (err) {
        setErrorMsg(normalizeApiError(err).message);
      }
      return;
    }

    if (!cleanPhone && !cleanEmail) {
      setErrorMsg('Provide either a phone number or an email address.');
      return;
    }
    if (isCrossBranch && !confirmCrossBranch) {
      setErrorMsg(
        'Please confirm cross-branch assignment before assigning this staff member.',
      );
      return;
    }

    const createPayload: CreateLeadPayload = {
      fullName: cleanName,
      phoneCountryCode: cleanPhone
        ? phoneCountryCode.trim().slice(0, 5) || '+91'
        : undefined,
      phoneNumber: cleanPhone || undefined,
      email: cleanEmail || undefined,
      leadSource: leadSource as LeadSource,
      sourceDetail: sourceDetail.trim() || undefined,
      branchId: branchId || undefined,
      interestedServiceId: interestedServiceId || undefined,
      assignedStaffId: assignedStaffId || undefined,
      confirmCrossBranchAssignment: isCrossBranch
        ? confirmCrossBranch
        : undefined,
    };

    try {
      const created = await createLead.mutateAsync(createPayload);
      onSuccess?.(created);
      onClose();
    } catch (err) {
      setErrorMsg(normalizeApiError(err).message);
    }
  };

  const isPending = createLead.isPending || updateLead.isPending;

  return (
    <SMSModal
      visible={visible}
      onClose={isPending ? () => undefined : onClose}
      title={isEdit ? 'Edit Lead Details' : 'Quick-Capture Lead'}
      subtitle={
        isEdit
          ? 'Update lead profile, inquiry interest, and branch details.'
          : 'Capture an inquiry from call, walk-in, WhatsApp, or website.'
      }
      dismissOnBackdropPress={!isPending}
      showCloseButton={!isPending}
      testID="lead-quick-capture-modal"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            title="Cancel"
            variant="outline"
            disabled={isPending}
            onPress={onClose}
            style={{ flex: 1 }}
          />
          <SMSButton
            title={isEdit ? 'Save Changes' : 'Save Lead'}
            loading={isPending}
            onPress={() => void handleSubmit()}
            style={{ flex: 1.4 }}
            testID="lead-quick-capture-submit"
          />
        </View>
      }
    >
      <View style={styles.formBody}>
        {errorMsg ? (
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderColor: theme.colors.danger,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.danger, fontSize: 13 }}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        <SMSInput
          label="Full Name"
          required
          placeholder="e.g. Priya Sharma"
          value={fullName}
          onChangeText={setFullName}
          testID="lead-form-fullname"
        />

        <View style={styles.phoneRow}>
          <View style={{ width: 92 }}>
            <SMSInput
              label="Code"
              placeholder="+91"
              value={phoneCountryCode}
              onChangeText={(text) => setPhoneCountryCode(text.slice(0, 5))}
              maxLength={5}
            />
          </View>
          <View style={{ flex: 1 }}>
            <SMSInput
              label="Phone Number"
              placeholder="e.g. 9876543210"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              testID="lead-form-phone"
            />
          </View>
        </View>

        <SMSInput
          label="Email Address"
          placeholder="priya@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          testID="lead-form-email"
        />

        {!isEdit && exactMatches.length > 0 ? (
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <View style={styles.alertHead}>
              <UserCheck size={16} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.warning,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                Matching Customer Profile Found
              </Text>
            </View>
            {exactMatches.map((match) => (
              <Pressable
                key={match.id}
                onPress={() => {
                  onClose();
                  onOpenCustomer?.(match.id);
                }}
                style={[
                  styles.matchItem,
                  {
                    backgroundColor: theme.colors.card,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.sm,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    {match.fullName} ({match.customerCode})
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {match.phoneNumber || match.email || 'Existing customer'}
                  </Text>
                </View>
                {onOpenCustomer ? (
                  <ExternalLink size={14} color={theme.colors.primary} />
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}

        {!isEdit && fuzzyWarnings.length > 0 && exactMatches.length === 0 ? (
          <View
            style={[
              styles.alertBox,
              {
                backgroundColor: theme.colors.goldSoft,
                borderColor: theme.colors.gold,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={{ color: theme.colors.goldText, fontSize: 12 }}>
              Similar phone numbers exist:{' '}
              {fuzzyWarnings
                .map((m) => `${m.fullName} (${m.customerCode})`)
                .join(', ')}
            </Text>
          </View>
        ) : null}

        <SMSDropdown
          label="Lead Source"
          required
          options={LEAD_SOURCE_OPTIONS}
          value={leadSource}
          onChange={setLeadSource}
          testID="lead-form-source"
        />

        <SMSInput
          label="Source Detail (Optional)"
          placeholder="e.g. Instagram Bridal Ad"
          value={sourceDetail}
          onChangeText={setSourceDetail}
        />

        <SMSDropdown
          label="Target Branch"
          options={branchOptions}
          value={branchId}
          onChange={setBranchId}
          searchable={branchOptions.length > 6}
          testID="lead-form-branch"
        />

        <SMSDropdown
          label="Interested Service (Optional)"
          options={serviceOptions}
          value={interestedServiceId}
          onChange={setInterestedServiceId}
          searchable
          searchPlaceholder="Search services..."
          testID="lead-form-service"
        />

        {!isEdit ? (
          <>
            <SMSDropdown
              label="Initial Assignee (Optional)"
              helperText="Leave blank to let round-robin auto-assignment handle it when enabled."
              options={staffOptions}
              value={assignedStaffId}
              onChange={(val) => {
                setAssignedStaffId(val);
                setConfirmCrossBranch(false);
              }}
              searchable={staffOptions.length > 6}
              searchPlaceholder="Search staff..."
              testID="lead-form-assignee"
            />

            {isCrossBranch ? (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderColor: theme.colors.warning,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.alertHead}>
                  <AlertTriangle size={15} color={theme.colors.warning} />
                  <Text
                    style={{
                      color: theme.colors.warning,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    Cross-Branch Assignment Warning
                  </Text>
                </View>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                  Selected staff member is not rostered to this lead&apos;s branch.
                </Text>
                <SMSCheckbox
                  label="I confirm this cross-branch assignment"
                  checked={confirmCrossBranch}
                  onChange={setConfirmCrossBranch}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  formBody: {
    gap: 12,
  },
  phoneRow: {
    flexDirection: 'row',
    gap: 10,
  },
  alertBox: {
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  alertHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 8,
    gap: 8,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
  },
});
