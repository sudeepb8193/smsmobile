import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import { servicePackagesApi } from '../api/servicePackages.api';
import { useServicePackageMutations } from '../hooks/useServicePackages';
import type {
  PackageLookupBranch,
  PackageLookupStaff,
  PackagePurchaseRecord,
} from '../types';
import {
  generateClientIdempotencyKey,
  MAX_REDEEM_QUANTITY,
  sanitizeIntegerInput,
  validatePositiveInt,
} from '../utils/packageValidation';

export interface RedeemPackageModalProps {
  visible: boolean;
  purchase: PackagePurchaseRecord | null;
  defaultServiceId?: string;
  onClose: () => void;
  onRedeemed?: () => void;
}

function RedeemPackageModalContent({
  purchase,
  defaultServiceId = '',
  onClose,
  onRedeemed,
}: {
  purchase: PackagePurchaseRecord;
  defaultServiceId?: string;
  onClose: () => void;
  onRedeemed?: () => void;
}) {
  const theme = useSmsTheme();
  const mutations = useServicePackageMutations();
  const itemList = purchase.items || purchase.remainingItems || [];
  const isUnlimited = purchase.usageLimitType === 'unlimited_within_validity';

  const [branches, setBranches] = useState<PackageLookupBranch[]>([]);
  const [staffList, setStaffList] = useState<PackageLookupStaff[]>([]);
  const [branchId, setBranchId] = useState(
    () => purchase.branch?.id || purchase.branchId || '',
  );
  const [staffId, setStaffId] = useState('');
  const [quantityUsed, setQuantityUsed] = useState('1');
  const [quantityError, setQuantityError] = useState('');
  const [idempotencyKey] = useState(() =>
    generateClientIdempotencyKey('redeem'),
  );
  const [serviceId, setServiceId] = useState(() => {
    const availableItems = itemList.filter(
      (i) => isUnlimited || (i.quantityRemaining ?? 0) > 0,
    );
    return defaultServiceId &&
      availableItems.some((i) => i.serviceId === defaultServiceId)
      ? defaultServiceId
      : availableItems[0]?.serviceId || itemList[0]?.serviceId || '';
  });

  useEffect(() => {
    let active = true;
    servicePackagesApi
      .lookupBranches()
      .then((list) => {
        if (active) setBranches(Array.isArray(list) ? list : []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    servicePackagesApi
      .lookupStaff(branchId || undefined)
      .then((list) => {
        if (active) setStaffList(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setStaffList([]);
      });
    return () => {
      active = false;
    };
  }, [branchId]);

  const selectedItem = itemList.find((i) => i.serviceId === serviceId);
  const maxQty = isUnlimited
    ? MAX_REDEEM_QUANTITY
    : Math.min(
        MAX_REDEEM_QUANTITY,
        Math.max(0, selectedItem?.quantityRemaining ?? 0),
      );

  const serviceOptions = itemList
    .filter((item) => isUnlimited || (item.quantityRemaining ?? 0) > 0)
    .map((item) => ({
      value: item.serviceId,
      label: isUnlimited
        ? `${item.serviceName} (Unlimited • ${item.quantityUsed} used)`
        : `${item.serviceName} (${item.quantityRemaining}/${item.quantityIncluded} left)`,
    }));

  const branchOptions = branches.map((b) => ({
    value: b.id,
    label: b.name,
  }));

  const staffOptions = [
    { value: '', label: 'Unassigned / Front Desk Counter' },
    ...staffList.map((s) => ({
      value: s.id,
      label: `${s.displayName} (${s.employeeCode})`,
    })),
  ];

  const handleSubmit = async () => {
    if (!serviceId || !branchId) return;
    const qtyErr = validatePositiveInt(quantityUsed, {
      required: true,
      min: 1,
      max: Math.max(1, maxQty),
      label: 'Sessions to redeem',
    });
    if (qtyErr) {
      setQuantityError(qtyErr);
      return;
    }

    try {
      await mutations.redeemPackage.mutateAsync({
        purchaseId: purchase.id,
        payload: {
          serviceId,
          branchId,
          ...(staffId ? { staffId } : {}),
          quantityUsed: Number(quantityUsed),
          idempotencyKey,
        },
      });
      onRedeemed?.();
      onClose();
    } catch {
      // Handled in mutation toast
    }
  };

  return (
    <SMSModal
      testID="redeem-package-modal"
      visible
      onClose={mutations.redeemPackage.isPending ? () => undefined : onClose}
      title="Redeem Package Session"
      footer={
        <View style={styles.footerRow}>
          <SMSButton
            testID="redeem-cancel-btn"
            title="Cancel"
            variant="outline"
            disabled={mutations.redeemPackage.isPending}
            onPress={onClose}
            style={styles.flex1}
          />
          <SMSButton
            testID="redeem-submit-btn"
            title="Record Redemption"
            variant="primary"
            disabled={!serviceId || !branchId || (!isUnlimited && maxQty <= 0)}
            loading={mutations.redeemPackage.isPending}
            onPress={() => void handleSubmit()}
            style={styles.flex1}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.summaryBox,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {purchase.customer?.fullName}{' '}
            <Text style={{ color: theme.colors.textMuted, fontWeight: '400' }}>
              • {purchase.packageName}
            </Text>
          </Text>
        </View>

        <SMSDropdown
          testID="redeem-service-select"
          label="Service to Redeem"
          required
          placeholder="Select service credit"
          options={serviceOptions}
          value={serviceId}
          onChange={setServiceId}
        />

        <SMSDropdown
          testID="redeem-branch-select"
          label="Redeeming Branch"
          required
          placeholder="Select branch"
          options={branchOptions}
          value={branchId}
          onChange={setBranchId}
        />

        <SMSInput
          testID="redeem-quantity-input"
          label="Sessions to Redeem"
          required
          keyboardType="number-pad"
          maxLength={3}
          value={quantityUsed}
          onChangeText={(raw) => {
            const val = sanitizeIntegerInput(raw);
            setQuantityUsed(val);
            setQuantityError(
              val
                ? validatePositiveInt(val, {
                    required: true,
                    min: 1,
                    max: Math.max(1, maxQty),
                    label: 'Sessions to redeem',
                  })
                : 'Sessions to redeem is required',
            );
          }}
          error={quantityError || undefined}
        />

        <SMSDropdown
          testID="redeem-staff-select"
          label="Performing Staff (Optional)"
          searchable
          placeholder="Select stylist / therapist"
          options={staffOptions}
          value={staffId}
          onChange={setStaffId}
        />
      </View>
    </SMSModal>
  );
}

export function RedeemPackageModal({
  visible,
  purchase,
  defaultServiceId,
  onClose,
  onRedeemed,
}: RedeemPackageModalProps) {
  if (!visible || !purchase) return null;
  return (
    <RedeemPackageModalContent
      key={purchase.id}
      purchase={purchase}
      defaultServiceId={defaultServiceId}
      onClose={onClose}
      onRedeemed={onRedeemed}
    />
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  summaryBox: { padding: 12, borderWidth: 1 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
});
