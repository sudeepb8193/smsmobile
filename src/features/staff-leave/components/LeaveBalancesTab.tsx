import { StyleSheet, Text, View } from 'react-native';
import { RefreshCw, Scale } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { LeaveBalanceRecord, LeaveTypeRecord } from '../types';
import { getStaffDisplayName, LEAVE_YEAR_OPTIONS } from '../utils';

export interface LeaveBalancesTabProps {
  balances: LeaveBalanceRecord[];
  totalCount?: number;
  isLoading?: boolean;
  isFetchingNextPage?: boolean;
  hasNextPage?: boolean;
  onLoadMore?: () => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
  leaveTypeFilter: string;
  onLeaveTypeChange: (val: string) => void;
  year: number;
  onYearChange: (year: number) => void;
  leaveTypes: LeaveTypeRecord[];
  onOpenAdjustModal: (prefill?: {
    staffId?: string;
    leaveTypeId?: string;
  }) => void;
  onOpenAccrualModal: () => void;
  onInitializeBalances: () => void;
  isInitializing?: boolean;
  canManage?: boolean;
}

export function LeaveBalancesTab({
  balances,
  totalCount = 0,
  isLoading = false,
  isFetchingNextPage = false,
  hasNextPage = false,
  onLoadMore,
  searchTerm,
  onSearchChange,
  leaveTypeFilter,
  onLeaveTypeChange,
  year,
  onYearChange,
  leaveTypes,
  onOpenAdjustModal,
  onOpenAccrualModal,
  onInitializeBalances,
  isInitializing = false,
  canManage = false,
}: LeaveBalancesTabProps) {
  const theme = useSmsTheme();

  return (
    <View testID="leave-balances-tab" style={styles.container}>
      <SMSCard style={styles.filterCard}>
        <SMSSearchInput
          testID="balances-search-input"
          placeholder="Search employee..."
          value={searchTerm}
          onChangeText={onSearchChange}
        />

        <View style={styles.row}>
          <View style={styles.typeCol}>
            <SMSDropdown
              testID="balances-type-filter"
              label="Leave Type"
              value={leaveTypeFilter}
              onChange={onLeaveTypeChange}
              options={[
                { value: '', label: 'All Leave Types' },
                ...leaveTypes.map((lt) => ({
                  value: lt.id,
                  label: `${lt.name} (${lt.code})`,
                })),
              ]}
            />
          </View>
          <View style={styles.yearCol}>
            <SMSDropdown
              testID="balances-year-select"
              label="Year"
              value={String(year)}
              onChange={(val) => onYearChange(Number(val))}
              options={LEAVE_YEAR_OPTIONS}
            />
          </View>
        </View>

        <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
          Showing {balances.length} of {totalCount} records
        </Text>

        {canManage ? (
          <View style={styles.row}>
            <SMSButton
              testID="balances-accrual-btn"
              title="Accrual / Rollover"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} color={theme.colors.primary} />}
              onPress={onOpenAccrualModal}
              style={styles.half}
            />
            <SMSButton
              testID="balances-adjust-btn"
              title="Manual Adjust"
              variant="primary"
              size="sm"
              leftIcon={<Scale size={14} color="#FFFFFF" />}
              onPress={() => onOpenAdjustModal()}
              style={styles.half}
            />
          </View>
        ) : null}
      </SMSCard>

      {isLoading && balances.length === 0 ? (
        <SMSLoading label="Loading staff leave balances..." />
      ) : balances.length > 0 ? (
        <View style={styles.list}>
          {balances.map((b) => {
            const staffName = getStaffDisplayName(b.staff);
            const entitled = Number(b.entitledDays ?? 0);
            const accrued = Number(b.accruedDays ?? 0);
            const used = Number(b.usedDays ?? 0);
            const pending = Number(b.pendingDays ?? 0);
            const available = Number(
              b.availableDays ?? b.closingBalanceDays ?? 0,
            );
            const pool = entitled > 0 ? entitled : accrued > 0 ? accrued : 1;
            const usedPct = Math.min(100, Math.round((used / pool) * 100));

            return (
              <SMSCard
                key={b.id}
                testID={`balance-card-${b.id}`}
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <View style={styles.identity}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 14,
                        fontWeight: '700',
                      }}
                    >
                      {staffName}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {b.staff?.employeeCode || 'N/A'} •{' '}
                      {b.staff?.homeBranch?.name ||
                        b.staff?.branch?.name ||
                        'All Branches'}
                    </Text>
                  </View>
                  <SMSBadge
                    label={`${b.leaveType?.name || 'Leave'} (${b.leaveType?.code || 'LV'})`}
                    variant="primary"
                    size="sm"
                  />
                </View>

                <View
                  style={[
                    styles.metricsBox,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Entitled / Accrued
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {entitled}d / {accrued}d
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Used / Pending
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.danger,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {used}d / {pending}d
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Available
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.success,
                        fontSize: 14,
                        fontWeight: '800',
                      }}
                    >
                      {available}d
                    </Text>
                  </View>
                  <View style={styles.metricCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Utilization ({usedPct}%)
                    </Text>
                    <View
                      style={[
                        styles.progressTrack,
                        { backgroundColor: theme.colors.borderSubtle },
                      ]}
                    >
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${usedPct}%`,
                            backgroundColor: theme.colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>

                {canManage ? (
                  <View style={styles.actionsRow}>
                    <SMSButton
                      testID={`balance-row-adjust-${b.id}`}
                      title="Adjust"
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        onOpenAdjustModal({
                          staffId: b.staffId,
                          leaveTypeId: b.leaveTypeId,
                        })
                      }
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}

          {hasNextPage && onLoadMore ? (
            <SMSButton
              testID="balances-load-more-btn"
              title={
                isFetchingNextPage ? 'Loading more...' : 'Load More Balances'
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
          title="No Leave Balances Found"
          description="No staff leave balances have been initialized for the selected year or filters."
          actionLabel={
            canManage
              ? isInitializing
                ? 'Initializing...'
                : 'Initialize Staff Balances'
              : undefined
          }
          onAction={canManage ? onInitializeBalances : undefined}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  filterCard: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  typeCol: { flex: 1.5 },
  yearCol: { flex: 1 },
  list: { gap: 10 },
  card: { gap: 10 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  identity: { flex: 1, gap: 2 },
  metricsBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  metricCell: { width: '46%', gap: 3 },
  progressTrack: {
    height: 6,
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: { height: '100%', borderRadius: 99 },
  actionsRow: { alignItems: 'flex-end' },
});
