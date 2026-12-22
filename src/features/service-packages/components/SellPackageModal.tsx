import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch } from '@/hooks';
import { SMSDatePicker, SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import { servicePackagesApi } from '../api/servicePackages.api';
import { useServicePackageMutations } from '../hooks/useServicePackages';
import type {
  PackageLookupBranch,
  PackageLookupCustomer,
  ServicePackageRecord,
} from '../types';
import {
  formatCurrency,
  generateClientIdempotencyKey,
  MAX_PACKAGE_PRICE,
  sanitizeDecimalInput,
  toIsoDateString,
  validateDecimalAmount,
} from '../utils/packageValidation';

export interface SellPackageModalProps {
  visible: boolean;
  pkg: ServicePackageRecord | null;
  onClose: () => void;
  onSold?: () => void;
}

function SellPackageForm({
  pkg,
  onClose,
  onSold,
}: {
  pkg: ServicePackageRecord;
  onClose: () => void;
  onSold?: () => void;
}) {
  const theme = useSmsTheme();
  const { selectedBranch } = useBranch();
  const mutations = useServicePackageMutations();

  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState<PackageLookupCustomer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [branches, setBranches] = useState<PackageLookupBranch[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [branchId, setBranchId] = useState(() => selectedBranch?.id ?? '');
  const [pricePaidAmount, setPricePaidAmount] = useState(() =>
    String(pkg.packagePriceAmount ?? '0'),
  );
  const [priceError, setPriceError] = useState('');
  const [purchaseDate, setPurchaseDate] = useState<Date>(() => new Date());
  const [idempotencyKey] = useState(() =>
    generateClientIdempotencyKey('sale'),
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [branchList, branchMatrix] = await Promise.all([
          servicePackagesApi.lookupBranches(),
          servicePackagesApi.getBranchAvailability(pkg.id),
        ]);
        if (cancelled) return;
        const availableSet = new Set(
          (branchMatrix?.branches || [])
            .filter((b) => b.isAvailable)
            .map((b) => b.branchId),
        );
        const filtered = (Array.isArray(branchList) ? branchList : []).filter(
          (b) => availableSet.size === 0 || availableSet.has(b.id),
        );
        setBranches(filtered);
        const preferred =
          selectedBranch?.id && filtered.some((b) => b.id === selectedBranch.id)
            ? selectedBranch.id
            : filtered[0]?.id || '';
        setBranchId(preferred);
      } catch {
        // Rendered via empty dropdown options
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pkg.id, selectedBranch?.id]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) setLoadingCustomers(true);
      void servicePackagesApi
        .lookupCustomers(customerSearch)
        .then((list) => {
          if (active) setCustomers(Array.isArray(list) ? list : []);
        })
        .catch(() => {
          if (active) setCustomers([]);
        })
        .finally(() => {
          if (active) setLoadingCustomers(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerSearch]);

  const handleSubmit = async () => {
    if (!customerId || !branchId) return;
    const rawPaid =
      pricePaidAmount === ''
        ? String(pkg.packagePriceAmount ?? '0')
        : pricePaidAmount;
    const validationErr = validateDecimalAmount(rawPaid, {
      required: true,
      min: 0,
      max: MAX_PACKAGE_PRICE,
      label: 'Price paid amount',
    });
    if (validationErr) {
      setPriceError(validationErr);
      return;
    }

    try {
      await mutations.sellPackage.mutateAsync({
        packageId: pkg.id,
        payload: {
          customerId,
          branchId,
          pricePaidAmount: Number(rawPaid),
          purchaseDate: toIsoDateString(purchaseDate),
          idempotencyKey,
        },
      });
      onSold?.();
      onClose();
    } catch {
      // Toast handled in mutation
    }
  };

  return (
    <SMSModal
      testID="sell-package-modal"
      visible
      onClose={mutations.sellPackage.isPending ? () => undefined : onClose}
      title={`Sell Package: ${pkg.name}`}
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            testID="sell-cancel-btn"
            title="Cancel"
            variant="outline"
            disabled={mutations.sellPackage.isPending}
            onPress={onClose}
            style={styles.flex1}
          />
          <SMSButton
            testID="sell-submit-btn"
            title="Confirm Package Sale"
            variant="primary"
            disabled={!customerId || !branchId}
            loading={mutations.sellPackage.isPending}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.catalogBanner,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
            }}
          >
            Catalog Selling Price
          </Text>
          <Text
            style={{
              color: theme.colors.primary,
              fontSize: theme.typography.fontSizes.md,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {formatCurrency(pkg.packagePriceAmount)}
          </Text>
        </View>

        <View style={styles.customerBlock}>
          <View style={styles.labelRow}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Select Customer <Text style={{ color: theme.colors.danger }}>*</Text>
            </Text>
          </View>
          <SMSSearchInput
            testID="sell-customer-search"
            value={customerSearch}
            onChangeText={setCustomerSearch}
            placeholder="Search customer by name, phone, or email..."
          />

          <View
            style={[
              styles.customerList,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            {loadingCustomers ? (
              <View style={styles.centerRow}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  Searching customers...
                </Text>
              </View>
            ) : customers.length === 0 ? (
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  textAlign: 'center',
                  padding: 16,
                }}
              >
                No matching customers found. Try a different name, phone, or email.
              </Text>
            ) : (
              customers.map((c) => {
                const selected = customerId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    testID={`sell-customer-option-${c.id}`}
                    onPress={() => setCustomerId(c.id)}
                    style={[
                      styles.customerRow,
                      {
                        borderBottomColor: theme.colors.borderSubtle,
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.flex1}>
                      <Text
                        style={{
                          color: selected
                            ? theme.colors.primary
                            : theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.semibold,
                        }}
                      >
                        {c.fullName}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                        }}
                      >
                        {c.phoneNumber || c.email || 'No contact on file'}
                      </Text>
                    </View>
                    {selected ? (
                      <CheckCircle2 size={16} color={theme.colors.primary} />
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </View>
        </View>

        <SMSDropdown
          testID="sell-branch-select"
          label="Selling Branch"
          required
          placeholder="Select selling branch"
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
          value={branchId}
          onChange={setBranchId}
        />

        <SMSDatePicker
          testID="sell-purchase-date"
          label="Purchase Date"
          required
          value={purchaseDate}
          onChange={setPurchaseDate}
        />

        <SMSInput
          testID="sell-price-paid-input"
          label="Price Paid Amount (₹)"
          required
          keyboardType="decimal-pad"
          maxLength={11}
          value={pricePaidAmount}
          onChangeText={(raw) => {
            const val = sanitizeDecimalInput(raw);
            setPricePaidAmount(val);
            setPriceError(
              val
                ? validateDecimalAmount(val, {
                    required: true,
                    min: 0,
                    max: MAX_PACKAGE_PRICE,
                    label: 'Price paid amount',
                  })
                : '',
            );
          }}
          error={priceError || undefined}
          helperText="Enter 0 for complimentary packages. Freezes immutable price & service snapshots."
        />
      </View>
    </SMSModal>
  );
}

export function SellPackageModal({
  visible,
  pkg,
  onClose,
  onSold,
}: SellPackageModalProps) {
  if (!visible || !pkg) return null;
  return (
    <SellPackageForm
      key={pkg.id}
      pkg={pkg}
      onClose={onClose}
      onSold={onSold}
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  catalogBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
  },
  customerBlock: { gap: 8 },
  labelRow: { flexDirection: 'row', alignItems: 'center' },
  customerList: { borderWidth: 1, maxHeight: 200, overflow: 'hidden' },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
