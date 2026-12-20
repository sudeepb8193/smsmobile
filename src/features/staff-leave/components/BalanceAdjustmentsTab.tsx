import { StyleSheet, Text, View } from 'react-native';
import { ArrowDownRight, ArrowUpRight, Scale } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { LeaveBalanceTransaction } from '../types';
import { formatDateTime, getTransactionTypeMeta } from '../utils';

export interface BalanceAdjustmentsTabProps {
  transactions: LeaveBalanceTransaction[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  transactionTypeFilter: string;
  onTransactionTypeChange: (val: string) => void;
}

export function BalanceAdjustmentsTab({
  transactions,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  transactionTypeFilter,
  onTransactionTypeChange,
}: BalanceAdjustmentsTabProps) {
  const theme = useSmsTheme();

  return (
    <View testID="balance-adjustments-tab" style={styles.container}>
      <SMSCard style={styles.headerCard}>
        <View style={styles.titleRow}>
          <Scale size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 15,
              fontWeight: '700',
            }}
          >
            Balance Adjustment Audit Trail ({totalCount})
          </Text>
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Immutable ledger recording every balance change and mandatory reason.
        </Text>

        <SMSDropdown
          testID="adjustments-type-filter"
          label="Transaction Type"
          value={transactionTypeFilter}
          onChange={onTransactionTypeChange}
          options={[
            { value: '', label: 'All Transaction Types' },
            { value: 'MANUAL_ADJUSTMENT', label: 'Manual Adjustment' },
            { value: 'MONTHLY_ACCRUAL', label: 'Monthly Accrual' },
            { value: 'LEAVE_APPROVED', label: 'Leave Approved (Debit)' },
            { value: 'LEAVE_CANCELLED', label: 'Leave Cancelled (Credit)' },
            { value: 'CARRY_FORWARD', label: 'Year-End Carry Forward' },
            { value: 'INITIAL_GRANT', label: 'Initial Grant' },
          ]}
        />
      </SMSCard>

      {isLoading && transactions.length === 0 ? (
        <SMSLoading label="Loading balance audit ledger..." />
      ) : transactions.length > 0 ? (
        <View style={styles.list}>
          {transactions
            .filter(
              (tx) =>
                !transactionTypeFilter ||
                tx.transactionType === transactionTypeFilter,
            )
            .map((tx) => {
              const days = Number(tx.adjustmentDays ?? tx.amount ?? 0);
              const prevBal = tx.previousBalance ?? tx.beforeBalance;
              const nextBal = tx.newBalance ?? tx.afterBalance;
              const isPositive = days >= 0;
              const meta = getTransactionTypeMeta(tx.transactionType);

              return (
                <SMSCard
                  key={tx.id}
                  testID={`transaction-card-${tx.id}`}
                  style={styles.card}
                >
                  <View style={styles.topRow}>
                    <View style={styles.identity}>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 14,
                          fontWeight: '700',
                        }}
                      >
                        {tx.staffName || tx.staffId}
                      </Text>
                      <Text
                        style={{ color: theme.colors.textMuted, fontSize: 11 }}
                      >
                        {tx.leaveTypeName || tx.leaveTypeId} •{' '}
                        {formatDateTime(tx.createdAt)}
                      </Text>
                    </View>
                    <SMSBadge label={meta.label} variant={meta.variant} size="sm" />
                  </View>

                  <View
                    style={[
                      styles.deltaBox,
                      {
                        backgroundColor: theme.colors.cardHover,
                        borderColor: theme.colors.borderSubtle,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <View style={styles.deltaLeft}>
                      {isPositive ? (
                        <ArrowUpRight size={15} color={theme.colors.success} />
                      ) : (
                        <ArrowDownRight size={15} color={theme.colors.danger} />
                      )}
                      <Text
                        style={{
                          color: isPositive
                            ? theme.colors.success
                            : theme.colors.danger,
                          fontSize: 14,
                          fontWeight: '800',
                        }}
                      >
                        {isPositive ? `+${days}` : `${days}`}d
                      </Text>
                    </View>

                    <Text
                      style={{ color: theme.colors.textSecondary, fontSize: 12 }}
                    >
                      {prevBal !== null && prevBal !== undefined
                        ? `${prevBal}d`
                        : '—'}{' '}
                      →{' '}
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontWeight: '700',
                        }}
                      >
                        {nextBal !== null && nextBal !== undefined
                          ? `${nextBal}d`
                          : '—'}
                      </Text>
                    </Text>
                  </View>

                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: 12,
                    fontStyle: 'italic',
                  }}
                >
                  {tx.reason || 'Automated system adjustment'}
                </Text>
                {tx.notes ? (
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    Notes: {tx.notes}
                  </Text>
                ) : null}
              </SMSCard>
            );
          })}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="transactions-load-more-btn"
              title={
                isFetchingNextPage ? 'Loading more...' : 'Load More Entries'
              }
              variant="outline"
              loading={isFetchingNextPage}
              onPress={onLoadMore}
              fullWidth
            />
          ) : null}
        </View>
      ) : (
        <SMSEmptyState
          title="No Balance Transactions Logged"
          description="The audit ledger tracks all automated accruals and manual adjustments here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerCard: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { gap: 10 },
  card: { gap: 8 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  identity: { flex: 1, gap: 2 },
  deltaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    padding: 10,
  },
  deltaLeft: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
