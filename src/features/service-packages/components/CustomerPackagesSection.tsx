import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckSquare, Eye, Package } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { useCustomerPackagePurchasesQuery } from '../hooks/useServicePackages';
import type { PackagePurchaseRecord } from '../types';
import { formatCurrency, getPurchaseStatusMeta } from '../utils/packageValidation';
import { RedeemPackageModal } from './RedeemPackageModal';
import { PurchaseDetailModal } from './PurchaseDetailModal';

export interface CustomerPackagesSectionProps {
  customerId: string;
}

export function CustomerPackagesSection({
  customerId,
}: CustomerPackagesSectionProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();
  const canViewPurchases = can('service_packages.purchase_history');
  const canRedeem = can('service_packages.redeem');

  const { data, isLoading, isError, refetch } = useCustomerPackagePurchasesQuery(
    customerId,
    { limit: 20 },
    { enabled: Boolean(customerId) && canViewPurchases },
  );

  const [redeemPurchase, setRedeemPurchase] =
    useState<PackagePurchaseRecord | null>(null);
  const [detailPurchaseId, setDetailPurchaseId] = useState<string | null>(null);

  if (!canViewPurchases) return null;

  const purchases = data?.items ?? [];

  return (
    <SMSCard variant="elevated" style={styles.card}>
      <View>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontSize: theme.typography.fontSizes.md,
            fontWeight: theme.typography.fontWeights.bold,
          }}
        >
          Customer Service Packages
        </Text>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            marginTop: 2,
          }}
        >
          Active package balances, validity dates, and session redemptions
        </Text>
      </View>

      {isLoading ? (
        <SMSLoading label="Loading customer packages..." />
      ) : isError ? (
        <SMSErrorState
          message="Unable to load customer package balances."
          retryLabel="Retry"
          onRetry={() => void refetch()}
        />
      ) : purchases.length === 0 ? (
        <SMSEmptyState
          icon={<Package size={24} color={theme.colors.textMuted} />}
          title="No packages purchased"
          description="No service packages have been purchased by this customer yet."
        />
      ) : (
        <View style={styles.list}>
          {purchases.map((p) => {
            const statusMeta = getPurchaseStatusMeta(p.status);
            return (
              <View
                key={p.id}
                style={[
                  styles.purchaseBox,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flex1}>
                    <View style={styles.titleRow}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.sm,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        {p.packageName}
                      </Text>
                      <SMSBadge
                        label={statusMeta.label}
                        variant={statusMeta.variant}
                        size="sm"
                      />
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: 11,
                        marginTop: 2,
                      }}
                    >
                      Purchased {p.purchaseDate} • Expires {p.expiryDate} • Paid{' '}
                      {formatCurrency(p.pricePaidAmount)}
                    </Text>
                  </View>
                </View>

                <View style={styles.badges}>
                  {(p.items ?? []).map((item) => (
                    <SMSBadge
                      key={item.purchaseItemId || item.serviceId}
                      label={`${item.serviceName}: ${
                        item.quantityRemaining !== null
                          ? `${item.quantityRemaining}/${item.quantityIncluded} left`
                          : `Unlimited (${item.quantityUsed} used)`
                      }`}
                      variant="neutral"
                      size="sm"
                    />
                  ))}
                </View>

                <View style={styles.actions}>
                  <SMSButton
                    title="Ledger"
                    variant="outline"
                    size="sm"
                    leftIcon={<Eye size={13} color={theme.colors.primary} />}
                    onPress={() => setDetailPurchaseId(p.id)}
                    style={styles.flex1}
                  />
                  {canRedeem && p.status === 'active' ? (
                    <SMSButton
                      title="Redeem"
                      variant="primary"
                      size="sm"
                      leftIcon={
                        <CheckSquare size={13} color={theme.colors.onPrimary} />
                      }
                      onPress={() => setRedeemPurchase(p)}
                      style={styles.flex1}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <RedeemPackageModal
        visible={Boolean(redeemPurchase)}
        purchase={redeemPurchase}
        onClose={() => setRedeemPurchase(null)}
        onRedeemed={() => void refetch()}
      />

      <PurchaseDetailModal
        visible={Boolean(detailPurchaseId)}
        purchaseId={detailPurchaseId}
        onClose={() => setDetailPurchaseId(null)}
        onOpenRedeem={(detail) => {
          setDetailPurchaseId(null);
          setRedeemPurchase(detail);
        }}
      />
    </SMSCard>
  );
}

export { CustomerPackagesSection as default };

const styles = StyleSheet.create({
  card: { gap: 12 },
  list: { gap: 10 },
  purchaseBox: { padding: 12, borderWidth: 1, gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  flex1: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actions: { flexDirection: 'row', gap: 8 },
});
