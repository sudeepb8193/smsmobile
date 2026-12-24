import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeftRight,
  GitMerge,
  ShieldAlert,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSInput,
  SMSSkeletonCard,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import {
  useCustomerMergePreview,
  useCustomerMutations,
  useCustomersList,
} from '../hooks/useCustomers';
import type { ExecuteCustomerMergePayload } from '../types';

export function CustomerMergeScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    survivingId?: string;
    mergedId?: string;
  }>();
  const { user, role } = useAuth();
  const { selectedOrganization } = useBranch();
  const isSuperAdmin =
    String(role ?? user?.roleSlug ?? '')
      .toUpperCase()
      .replace(/[\s-]+/g, '_') === 'SUPER_ADMIN';
  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;

  const [survivingId, setSurvivingId] = useState(params.survivingId ?? '');
  const [mergedId, setMergedId] = useState(params.mergedId ?? '');
  const [reason, setReason] = useState('Duplicate walk-in and portal profile');
  const [reasonError, setReasonError] = useState('');
  const [mergeError, setMergeError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [choices, setChoices] = useState<
    ExecuteCustomerMergePayload['fieldChoices']
  >({
    fullName: 'surviving',
    email: 'surviving',
    phone: 'surviving',
    dateOfBirth: 'surviving',
    gender: 'surviving',
    registeredBranchId: 'surviving',
    allergyStrategy: 'combine',
    marketingConsentChoice: 'keep_surviving',
  });

  const directoryQuery = useCustomersList(
    { page: 1, limit: 100 },
    effectiveOrgId,
  );
  const allCustomers = useMemo(
    () => directoryQuery.data?.items ?? [],
    [directoryQuery.data],
  );

  const previewQuery = useCustomerMergePreview(
    survivingId,
    mergedId,
    effectiveOrgId,
  );
  const preview = previewQuery.data;
  const { mergeCustomers } = useCustomerMutations(effectiveOrgId);

  const customerOptions = useMemo(
    () =>
      allCustomers.map((c) => ({
        value: c.id,
        label: `${c.fullName} (${c.customerCode}) — ${c.email || c.phoneNumber || 'No contact'}`,
      })),
    [allCustomers],
  );

  const handleSwap = () => {
    setSurvivingId(mergedId);
    setMergedId(survivingId);
    setMergeError('');
  };

  const openConfirm = () => {
    setMergeError('');
    if (!reason.trim()) {
      setReasonError('Audit reason is required before executing a merge');
      return;
    }
    setConfirmOpen(true);
  };

  const handleExecute = async () => {
    setMergeError('');
    try {
      const idempotencyKey = `merge:${survivingId}:${mergedId}:${Date.now()}`;
      const res = await mergeCustomers.mutateAsync({
        survivingCustomerId: survivingId,
        mergedCustomerId: mergedId,
        reason: reason.trim(),
        idempotencyKey,
        fieldChoices: choices,
      });
      setConfirmOpen(false);
      router.replace({
        pathname: '/(staff)/customers/[id]',
        params: { id: res?.survivingCustomerId || survivingId },
      });
    } catch (err) {
      setConfirmOpen(false);
      setMergeError(normalizeApiError(err).message);
    }
  };

  return (
    <RoutePermissionGate
      title="Merge Duplicate Customers"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        ],
        requiredPermission: 'customers.merge',
      }}
    >
      <SMSScreen
        scrollable
        padded={false}
        header={
          <AppHeader
            title="Merge Duplicates"
            subtitle="Consolidate records & preserve package credits"
            onBackPress={() => router.back()}
          />
        }
      >

        <View style={styles.content}>
          {mergeError ? (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {mergeError}
              </Text>
            </View>
          ) : null}

          <SMSCard variant="elevated" style={styles.card}>
            <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
              Select Profiles to Consolidate
            </Text>

            <SMSDropdown
              testID="merge-surviving-select"
              label="Surviving Profile (Kept Active)"
              required
              searchable
              placeholder="Search surviving profile..."
              value={survivingId}
              options={customerOptions}
              onChange={(val) => setSurvivingId(val)}
            />

            <View style={styles.swapRow}>
              <SMSButton
                title="Swap Profiles"
                size="sm"
                variant="outline"
                disabled={!survivingId && !mergedId}
                leftIcon={<ArrowLeftRight size={14} color={theme.colors.primary} />}
                onPress={handleSwap}
              />
            </View>

            <SMSDropdown
              testID="merge-absorbed-select"
              label="Absorbed Duplicate Profile (Soft-Deleted)"
              required
              searchable
              placeholder="Search duplicate profile..."
              value={mergedId}
              options={customerOptions.filter((o) => o.value !== survivingId)}
              onChange={(val) => setMergedId(val)}
            />
          </SMSCard>

          {survivingId && mergedId && survivingId === mergedId ? (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.lg,
                },
              ]}
            >
              <Text style={{ color: theme.colors.danger, fontSize: 12, fontWeight: '700' }}>
                Please choose two distinct customer profiles.
              </Text>
            </View>
          ) : null}

          {previewQuery.isLoading ? (
            <SMSSkeletonCard />
          ) : preview ? (
            <View style={{ gap: 14 }}>
              {!preview.canMerge ? (
                <View
                  style={[
                    styles.alertBox,
                    {
                      backgroundColor: theme.colors.dangerSoft,
                      borderColor: theme.colors.danger,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  <View style={styles.rowGap}>
                    <ShieldAlert size={16} color={theme.colors.danger} />
                    <Text
                      style={{
                        color: theme.colors.danger,
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      Merge Blocked — Policy & Security Guard
                    </Text>
                  </View>
                  {preview.blockingReasons.map((b) => (
                    <Text
                      key={b.code}
                      style={{ color: theme.colors.textPrimary, fontSize: 12 }}
                    >
                      {b.code}: {b.message}
                    </Text>
                  ))}
                </View>
              ) : null}

              {[
                {
                  title: 'Surviving Profile',
                  data: preview.surviving,
                  variant: 'success' as const,
                },
                {
                  title: 'Absorbed Duplicate',
                  data: preview.merged,
                  variant: 'warning' as const,
                },
              ].map((side) => (
                <SMSCard key={side.title} variant="outlined" style={{ gap: 6 }}>
                  <View style={styles.between}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 14,
                      }}
                    >
                      {side.title}: {side.data.fullName}
                    </Text>
                    <SMSBadge
                      label={side.data.customerCode}
                      variant={side.variant}
                      size="sm"
                    />
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Email: {side.data.email || '—'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Phone:{' '}
                    {side.data.phoneNormalized || side.data.phoneNumber || '—'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Branch: {side.data.registeredBranch?.name || 'All Branches'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Portal:{' '}
                    {side.data.user
                      ? `${side.data.user.email} (Linked)`
                      : 'Unlinked'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Records: {side.data._count?.customerPackagePurchases || 0}{' '}
                    packages • {side.data._count?.customerNotes || 0} notes •{' '}
                    {side.data._count?.customerAddresses || 0} addresses
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    Marketing Consent:{' '}
                    {side.data.customerPreferences?.marketingOptIn
                      ? 'Opted In'
                      : 'Opted Out'}
                  </Text>
                </SMSCard>
              ))}

              <SMSCard variant="elevated" style={styles.card}>
                <Text
                  style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}
                >
                  Field & Consent Resolution
                </Text>

                {(
                  [
                    { key: 'fullName', label: 'Full Name' },
                    { key: 'email', label: 'Email Address' },
                    { key: 'phone', label: 'Phone Number' },
                    { key: 'registeredBranchId', label: 'Registered Branch' },
                  ] as const
                ).map((field) => (
                  <SMSDropdown
                    key={field.key}
                    label={field.label}
                    value={choices[field.key]}
                    onChange={(val) =>
                      setChoices((p) => ({
                        ...p,
                        [field.key]: (val || 'surviving') as 'surviving' | 'merged',
                      }))
                    }
                    options={[
                      {
                        value: 'surviving',
                        label: 'Keep Surviving Profile Value',
                      },
                      {
                        value: 'merged',
                        label: 'Take Absorbed Duplicate Value',
                      },
                    ]}
                  />
                ))}

                <SMSDropdown
                  label="Allergy & Safety Notes Strategy"
                  value={choices.allergyStrategy}
                  onChange={(val) =>
                    setChoices((p) => ({
                      ...p,
                      allergyStrategy: val as
                        | 'combine'
                        | 'keep_surviving'
                        | 'take_merged',
                    }))
                  }
                  options={[
                    {
                      value: 'combine',
                      label: 'Combine Both Allergy Notes (Safest)',
                    },
                    { value: 'keep_surviving', label: 'Keep Surviving Only' },
                    { value: 'take_merged', label: 'Take Absorbed Only' },
                  ]}
                />

                <SMSDropdown
                  label="Marketing Consent Provenance"
                  value={choices.marketingConsentChoice}
                  onChange={(val) =>
                    setChoices((p) => ({
                      ...p,
                      marketingConsentChoice: val as
                        | 'keep_surviving'
                        | 'take_merged',
                    }))
                  }
                  options={[
                    {
                      value: 'keep_surviving',
                      label: 'Keep Surviving Consent & Provenance',
                    },
                    {
                      value: 'take_merged',
                      label: 'Take Absorbed Consent & Provenance',
                    },
                  ]}
                />

                <SMSInput
                  label="Audit Reason"
                  required
                  maxLength={255}
                  value={reason}
                  error={reasonError}
                  onChangeText={(t) => {
                    setReason(t);
                    setReasonError('');
                  }}
                />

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
                  <View style={styles.rowGap}>
                    <AlertTriangle size={14} color={theme.colors.warning} />
                    <Text
                      style={{
                        flex: 1,
                        color: theme.colors.warning,
                        fontSize: 11,
                      }}
                    >
                      Merging permanently consolidates packages, addresses, notes,
                      and tags into the surviving customer record.
                    </Text>
                  </View>
                </View>

                <SMSButton
                  testID="execute-merge-button"
                  title="Execute Atomic Merge"
                  disabled={!preview.canMerge}
                  loading={mergeCustomers.isPending}
                  leftIcon={<GitMerge size={16} color="#FFFFFF" />}
                  onPress={openConfirm}
                  fullWidth
                />
              </SMSCard>
            </View>
          ) : null}
        </View>

        <SMSConfirmationDialog
          visible={confirmOpen}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void handleExecute()}
          loading={mergeCustomers.isPending}
          title="Confirm Customer Profile Merge?"
          message="This will consolidate all records into the surviving profile and archive the duplicate record."
          confirmLabel="Confirm Merge"
          destructive
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  card: { gap: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  swapRow: { alignItems: 'center' },
  alertBox: { borderWidth: 1, padding: 12, gap: 6 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
