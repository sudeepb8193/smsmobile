import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Calculator,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { SMSErrorState } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard, SMSSkeletonCard } from '@/components/ui';
import { useCrmMutations, useCustomerMetrics } from '../hooks/useCustomers';
import { formatMoney } from '../utils/customerHelpers';

export interface CustomerLtvStripProps {
  customerId: string;
  orgId?: string | null;
  canViewMetrics?: boolean;
  canReconcile?: boolean;
}

export function CustomerLtvStrip({
  customerId,
  orgId,
  canViewMetrics = false,
  canReconcile = false,
}: CustomerLtvStripProps) {
  const theme = useSmsTheme();
  const metricsQuery = useCustomerMetrics(customerId, orgId, canViewMetrics);
  const { reconcileMetrics } = useCrmMutations(orgId);

  if (!canViewMetrics) return null;

  if (metricsQuery.isLoading) {
    return <SMSSkeletonCard />;
  }

  if (metricsQuery.isError) {
    return (
      <SMSErrorState
        title="Unable to load lifetime metrics"
        message={normalizeApiError(metricsQuery.error).message}
        retryLabel="Retry"
        onRetry={() => void metricsQuery.refetch()}
      />
    );
  }

  const m = metricsQuery.data;
  if (!m) return null;

  const decimals = m.currencyDecimalPlaces === 0 ? 0 : 2;
  const currency = m.currencyCode || 'INR';

  return (
    <View style={styles.container}>
      {!m.isVerified ? (
        <View
          style={[
            styles.quarantineBanner,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.rowGap}>
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.warning,
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              Unverified Refund Quarantine: {m.pendingQuarantineCount ?? 0}{' '}
              cancelled package refund(s) require Owner resolution before LTV
              certification.
            </Text>
          </View>
          <SMSBadge
            label="UNVERIFIED_QUARANTINED_REFUND"
            variant="warning"
            size="sm"
          />
        </View>
      ) : null}

      <View style={styles.grid}>
        <SMSCard variant="outlined" style={styles.metricCard}>
          <View style={styles.metricHeader}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
              Net Lifetime Spend
            </Text>
            <TrendingUp size={14} color={theme.colors.primary} />
          </View>
          <Text style={[styles.metricValue, { color: theme.colors.textPrimary }]}>
            {formatMoney(m.totalSpendAmount, currency, decimals)}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Gross: {formatMoney(m.grossSpendAmount, currency, decimals)}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <View style={styles.metricHeader}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
              Total Refunded
            </Text>
            <CreditCard size={14} color={theme.colors.warning} />
          </View>
          <Text style={[styles.metricValue, { color: theme.colors.textPrimary }]}>
            {formatMoney(m.totalRefundedAmount, currency, decimals)}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Settled tx: {m.settledFinancialTxCount ?? 0}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <View style={styles.metricHeader}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
              Average Ticket
            </Text>
            <Calculator size={14} color={theme.colors.info} />
          </View>
          <Text style={[styles.metricValue, { color: theme.colors.textPrimary }]}>
            {formatMoney(m.averageTicketAmount, currency, decimals)}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Active paid tx: {m.activePaidTxCount ?? 0}
          </Text>
        </SMSCard>

        <SMSCard variant="outlined" style={styles.metricCard}>
          <View style={styles.metricHeader}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
              Visits
            </Text>
            <UserCheck size={14} color={theme.colors.primary} />
          </View>
          <Text style={[styles.metricValue, { color: theme.colors.textPrimary }]}>
            {m.totalVisits ?? 0}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            {m.lastVisitDate
              ? `Last: ${String(m.lastVisitDate).slice(0, 10)}`
              : 'Awaiting completed visit'}
          </Text>
        </SMSCard>
      </View>

      <SMSCard variant="outlined" style={styles.ledgerCard}>
        <View style={styles.ledgerRow}>
          <View style={styles.rowGap}>
            <ShieldCheck
              size={16}
              color={m.isVerified ? theme.colors.success : theme.colors.warning}
            />
            <View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
                Ledger Integrity
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                {m.lastRecalculatedAt
                  ? `Synced ${new Date(m.lastRecalculatedAt).toLocaleDateString()}`
                  : 'Not yet recalculated'}
              </Text>
            </View>
          </View>
          <View style={styles.rowGap}>
            <SMSBadge
              label={m.isVerified ? 'Verified' : 'Quarantined'}
              variant={m.isVerified ? 'success' : 'warning'}
              size="sm"
            />
            {canReconcile ? (
              <SMSButton
                title="Reconcile"
                size="sm"
                variant="outline"
                leftIcon={<RefreshCw size={12} color={theme.colors.primary} />}
                loading={reconcileMetrics.isPending}
                onPress={() => void reconcileMetrics.mutateAsync(customerId)}
              />
            ) : null}
          </View>
        </View>
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  quarantineBanner: { borderWidth: 1, padding: 12, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricCard: { width: '48%', padding: 12, gap: 4 },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricValue: { fontSize: 16, fontWeight: '700' },
  ledgerCard: { padding: 12 },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
});
