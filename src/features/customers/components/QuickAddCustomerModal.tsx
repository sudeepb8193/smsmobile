import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, Building2, ExternalLink, UserPlus } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal, SMSSwitch } from '@/components/ui';
import { useCustomerMutations, useDuplicateCheck } from '../hooks/useCustomers';
import type { CustomerBranchRef, CustomerRecord } from '../types';
import { isValidEmail, isValidPhone } from '../utils/customerHelpers';

export interface QuickAddCustomerModalProps {
  visible: boolean;
  onClose: () => void;
  branches: CustomerBranchRef[];
  defaultBranchId?: string;
  orgId?: string | null;
  onCreated?: (customer: CustomerRecord) => void;
  onOpenCustomer?: (customerId: string) => void;
}

export function QuickAddCustomerModal({
  visible,
  onClose,
  branches,
  defaultBranchId = '',
  orgId,
  onCreated,
  onOpenCustomer,
}: QuickAddCustomerModalProps) {
  const theme = useSmsTheme();
  const { quickAdd } = useCustomerMutations(orgId);

  const [fullName, setFullName] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+1');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [registeredBranchId, setRegisteredBranchId] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [confirmFuzzyDuplicate, setConfirmFuzzyDuplicate] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [serverError, setServerError] = useState('');

  const [debouncedLookup, setDebouncedLookup] = useState({
    email: '',
    phoneNumber: '',
    phoneCountryCode: '+1',
  });

  const effectiveBranchId = defaultBranchId || registeredBranchId || '';

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedLookup({
        email: email.trim(),
        phoneNumber: phoneNumber.trim(),
        phoneCountryCode: phoneCountryCode.trim() || '+1',
      });
    }, 350);
    return () => clearTimeout(t);
  }, [email, phoneNumber, phoneCountryCode]);

  const dupQuery = useDuplicateCheck(
    {
      ...debouncedLookup,
      registeredBranchId: effectiveBranchId || undefined,
    },
    orgId,
    { enabled: visible },
  );

  const exactMatches = dupQuery.data?.exactMatches ?? [];
  const fuzzyWarnings = dupQuery.data?.fuzzyPhoneWarnings ?? [];
  const activeBranchObj = branches.find((b) => b.id === effectiveBranchId);

  const resetAndClose = () => {
    setFullName('');
    setPhoneCountryCode('+1');
    setPhoneNumber('');
    setEmail('');
    setRegisteredBranchId('');
    setMarketingOptIn(false);
    setConfirmFuzzyDuplicate(false);
    setErrors({});
    setServerError('');
    onClose();
  };

  const handleSubmit = async () => {
    setServerError('');
    const nextErrors: Record<string, string> = {};
    const cleanName = fullName.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      nextErrors.fullName = 'Full name is required';
    } else if (cleanName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters';
    }

    if (!cleanPhone && !cleanEmail) {
      nextErrors.phoneNumber = 'Provide a phone number or email address';
      nextErrors.email = 'Provide a phone number or email address';
    }

    if (cleanEmail && !isValidEmail(cleanEmail)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (cleanPhone && !isValidPhone(cleanPhone)) {
      nextErrors.phoneNumber = 'Please enter a valid phone number';
    }

    if (exactMatches.length > 0) {
      setServerError(
        'An exact matching customer already exists in this organization.',
      );
      return;
    }

    if (fuzzyWarnings.length > 0 && !confirmFuzzyDuplicate) {
      nextErrors.confirmFuzzyDuplicate =
        'Confirm that this is a distinct customer to proceed';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      const created = await quickAdd.mutateAsync({
        fullName: cleanName,
        phoneCountryCode: phoneCountryCode.trim() || '+1',
        phoneNumber: cleanPhone || undefined,
        email: cleanEmail || undefined,
        registeredBranchId: effectiveBranchId || undefined,
        marketingOptIn,
        confirmFuzzyDuplicate,
      });
      onCreated?.(created);
      resetAndClose();
    } catch (err) {
      setServerError(normalizeApiError(err).message);
    }
  };

  return (
    <SMSModal
      testID="quick-add-customer-modal"
      visible={visible}
      onClose={resetAndClose}
      title="Quick-Add Walk-In Customer"
      footer={
        <View style={styles.footerActions}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={resetAndClose}
            disabled={quickAdd.isPending}
            style={styles.footerBtn}
          />
          <SMSButton
            testID="quick-add-submit-btn"
            title="Register"
            variant="primary"
            leftIcon={<UserPlus size={16} color="#FFFFFF" />}
            loading={quickAdd.isPending}
            onPress={() => void handleSubmit()}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {serverError ? (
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
            <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
              {serverError}
            </Text>
          </View>
        ) : null}

        <SMSInput
          testID="quick-add-fullname-input"
          label="Full Name"
          required
          maxLength={150}
          placeholder="e.g. Ananya Sharma"
          value={fullName}
          error={errors.fullName}
          onChangeText={(text) => {
            setFullName(text);
            setErrors((p) => ({ ...p, fullName: undefined }));
          }}
        />

        <View style={styles.row}>
          <View style={{ width: 92 }}>
            <SMSInput
              label="Code"
              maxLength={8}
              placeholder="+1"
              value={phoneCountryCode}
              onChangeText={setPhoneCountryCode}
            />
          </View>
          <View style={{ flex: 1 }}>
            <SMSInput
              testID="quick-add-phone-input"
              label="Phone Number"
              maxLength={20}
              keyboardType="phone-pad"
              placeholder="e.g. 9876543210"
              value={phoneNumber}
              error={errors.phoneNumber}
              onChangeText={(text) => {
                setPhoneNumber(text);
                setConfirmFuzzyDuplicate(false);
                setErrors((p) => ({
                  ...p,
                  phoneNumber: undefined,
                  email: undefined,
                }));
              }}
            />
          </View>
        </View>

        <SMSInput
          testID="quick-add-email-input"
          label="Email Address"
          maxLength={150}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="client@example.com"
          value={email}
          error={errors.email}
          helperText="Provide at least a phone number or email address."
          onChangeText={(text) => {
            setEmail(text);
            setErrors((p) => ({
              ...p,
              email: undefined,
              phoneNumber: undefined,
            }));
          }}
        />

        {defaultBranchId && activeBranchObj ? (
          <View
            style={[
              styles.branchPill,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Building2 size={14} color={theme.colors.primary} />
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                color: theme.colors.textSecondary,
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              Registered Branch: {activeBranchObj.name}
            </Text>
          </View>
        ) : branches.length > 0 ? (
          <SMSDropdown
            label="Registered Branch (Optional)"
            placeholder="Organization-wide (No specific branch)"
            value={registeredBranchId}
            onChange={(val) => setRegisteredBranchId(val)}
            options={[
              { value: '', label: 'Organization-wide (No specific branch)' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        ) : null}

        <SMSSwitch
          label="Marketing & Promotional Opt-In"
          description="Customer opted in to receive offers and campaigns."
          value={marketingOptIn}
          onValueChange={setMarketingOptIn}
        />

        {exactMatches.length > 0 ? (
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
            <View style={styles.alertHeader}>
              <AlertTriangle size={14} color={theme.colors.danger} />
              <Text
                style={{
                  color: theme.colors.danger,
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                Exact duplicate customer already exists
              </Text>
            </View>
            {exactMatches.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  resetAndClose();
                  onOpenCustomer?.(m.id);
                }}
                style={[
                  styles.dupItem,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {m.fullName} ({m.customerCode})
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {m.email || m.phoneNormalized || m.phoneNumber}
                  </Text>
                </View>
                <ExternalLink size={14} color={theme.colors.primary} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {exactMatches.length === 0 && fuzzyWarnings.length > 0 ? (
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
            <View style={styles.alertHeader}>
              <AlertTriangle size={14} color={theme.colors.warning} />
              <Text
                style={{
                  color: theme.colors.warning,
                  fontWeight: '700',
                  fontSize: 12,
                }}
              >
                Possible duplicate phone match detected
              </Text>
            </View>
            {fuzzyWarnings.map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  resetAndClose();
                  onOpenCustomer?.(m.id);
                }}
                style={[
                  styles.dupItem,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {m.fullName} ({m.customerCode})
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {m.phoneNormalized || m.phoneNumber}
                  </Text>
                </View>
                <ExternalLink size={14} color={theme.colors.primary} />
              </Pressable>
            ))}
            <SMSSwitch
              label="Confirm separate customer"
              description="Create profile anyway after reviewing possible phone match."
              value={confirmFuzzyDuplicate}
              onValueChange={(val) => {
                setConfirmFuzzyDuplicate(val);
                setErrors((p) => ({ ...p, confirmFuzzyDuplicate: undefined }));
              }}
            />
            {errors.confirmFuzzyDuplicate ? (
              <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
                {errors.confirmFuzzyDuplicate}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  row: { flexDirection: 'row', gap: 10 },
  branchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  alertBox: { borderWidth: 1, padding: 10, gap: 8 },
  alertHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderWidth: 1,
  },
  footerActions: { flexDirection: 'row', gap: 10 },
  footerBtn: { flex: 1 },
});
