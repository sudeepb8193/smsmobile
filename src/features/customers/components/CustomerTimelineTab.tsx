import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  Ban,
  CalendarClock,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  FileText,
  GitMerge,
  Lock,
  Package,
  RotateCcw,
  Tag,
  UserPlus,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query/queryKeys';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSModal,
  SMSSkeletonCard,
} from '@/components/ui';
import { customersApi } from '../api/customers.api';
import type {
  CustomerTimelineDetailResponse,
  CustomerTimelineEvent,
} from '../types';
import { formatMoney } from '../utils/customerHelpers';

const STAFF_CATEGORY_OPTIONS = [
  { value: '', label: 'All Activity Categories' },
  { value: 'packages', label: 'Packages & Redemptions' },
  { value: 'payments', label: 'Payments & Refunds' },
  { value: 'bookings', label: 'Appointments' },
  { value: 'services', label: 'Services' },
  { value: 'notes_tags', label: 'Notes & Tags' },
  { value: 'profile', label: 'Profile Updates' },
];

const PORTAL_CATEGORY_OPTIONS = [
  { value: '', label: 'All Activity Categories' },
  { value: 'packages', label: 'Packages & Redemptions' },
  { value: 'payments', label: 'Payments & Refunds' },
  { value: 'bookings', label: 'Appointments' },
  { value: 'services', label: 'Services' },
];

function renderEventIcon(eventType: string, color: string) {
  switch (eventType) {
    case 'package_purchased':
    case 'package_redeemed':
      return <Package size={16} color={color} />;
    case 'package_cancelled':
      return <Ban size={16} color={color} />;
    case 'package_redemption_reversed':
      return <RotateCcw size={16} color={color} />;
    case 'refund_issued':
    case 'payment_received':
    case 'invoice_generated':
      return <CreditCard size={16} color={color} />;
    case 'note_added':
      return <FileText size={16} color={color} />;
    case 'tag_added':
      return <Tag size={16} color={color} />;
    case 'profile_merged':
      return <GitMerge size={16} color={color} />;
    case 'lead_converted':
      return <UserPlus size={16} color={color} />;
    case 'lead_followup':
      return <CalendarClock size={16} color={color} />;
    default:
      return <Clock size={16} color={color} />;
  }
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface CustomerTimelineTabProps {
  mode?: 'staff' | 'portal';
  customerId?: string;
  orgId?: string | null;
}

export function CustomerTimelineTab({
  mode = 'staff',
  customerId,
  orgId,
}: CustomerTimelineTabProps) {
  const theme = useSmsTheme();
  const isPortal = mode === 'portal';
  const { selectedBranch } = useBranch();
  const activeBranchId = !isPortal ? selectedBranch?.id || '' : '';

  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [extraState, setExtraState] = useState<{
    filterKey: string;
    items: CustomerTimelineEvent[];
    nextCursor: string | null;
    hasMore: boolean;
  }>({
    filterKey: '',
    items: [],
    nextCursor: null,
    hasMore: false,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailData, setDetailData] =
    useState<CustomerTimelineDetailResponse | null>(null);

  const queryParams = useMemo(
    () => ({
      category: category || undefined,
      branchId: activeBranchId || undefined,
      startDate: startDate ? `${toIsoDate(startDate)}T00:00:00.000Z` : undefined,
      endDate: endDate ? `${toIsoDate(endDate)}T23:59:59.999Z` : undefined,
      limit: 10,
    }),
    [category, activeBranchId, startDate, endDate],
  );

  const currentFilterKey = JSON.stringify({
    isPortal,
    customerId,
    orgId,
    ...queryParams,
  });

  const firstPageQuery = useQuery({
    queryKey: isPortal
      ? queryKeys.customers.portalTimeline(orgId, queryParams)
      : queryKeys.customers.timeline(orgId, customerId, queryParams),
    queryFn: () =>
      isPortal
        ? customersApi.getPortalCrmTimeline(queryParams)
        : customersApi.getCustomerTimeline(customerId!, queryParams, orgId),
    enabled: Boolean(isPortal || (customerId && orgId)),
  });

  const baseItems = firstPageQuery.data?.items ?? [];
  const activeExtra =
    extraState.filterKey === currentFilterKey ? extraState : null;
  const items = activeExtra ? [...baseItems, ...activeExtra.items] : baseItems;
  const nextCursor = activeExtra
    ? activeExtra.nextCursor
    : firstPageQuery.data?.nextCursor ?? null;
  const hasMore = activeExtra
    ? activeExtra.hasMore
    : Boolean(firstPageQuery.data?.hasMore);
  const summaryCounts = !isPortal
    ? firstPageQuery.data?.summaryCounts ?? {}
    : {};

  const handleLoadOlder = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const nextParams = { ...queryParams, cursor: nextCursor };
      const res = isPortal
        ? await customersApi.getPortalCrmTimeline(nextParams)
        : await customersApi.getCustomerTimeline(customerId!, nextParams, orgId);
      setExtraState((prev) => ({
        filterKey: currentFilterKey,
        items: [
          ...(prev.filterKey === currentFilterKey ? prev.items : []),
          ...(res?.items ?? []),
        ],
        nextCursor: res?.nextCursor ?? null,
        hasMore: Boolean(res?.hasMore),
      }));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleOpenDetails = async (eventItem: CustomerTimelineEvent) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setDetailError('');
    setDetailData(null);
    try {
      const res = isPortal
        ? await customersApi.getPortalCrmTimelineDetail(eventItem.id)
        : await customersApi.getCustomerTimelineEventDetails(
            customerId!,
            eventItem.id,
            orgId,
          );
      setDetailData(res);
    } catch (err) {
      setDetailError(normalizeApiError(err).message);
    } finally {
      setDetailLoading(false);
    }
  };

  const resetFilters = () => {
    setCategory('');
    setStartDate(null);
    setEndDate(null);
  };

  return (
    <View style={styles.container}>
      <SMSCard variant="outlined" style={styles.filterCard}>
        <SMSDropdown
          label="Activity Category"
          value={category}
          onChange={setCategory}
          options={isPortal ? PORTAL_CATEGORY_OPTIONS : STAFF_CATEGORY_OPTIONS}
        />

        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <SMSDatePicker
              label="From Date"
              value={startDate}
              maxDate={endDate ?? undefined}
              onChange={setStartDate}
            />
          </View>
          <View style={{ flex: 1 }}>
            <SMSDatePicker
              label="To Date"
              value={endDate}
              minDate={startDate ?? undefined}
              onChange={setEndDate}
            />
          </View>
        </View>

        {category || startDate || endDate ? (
          <SMSButton
            title="Clear Filters"
            variant="ghost"
            size="sm"
            onPress={resetFilters}
          />
        ) : null}

        {!isPortal && Object.keys(summaryCounts).length > 0 ? (
          <View style={styles.chipsWrap}>
            {Object.entries(summaryCounts).map(([cat, cnt]) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() =>
                    setCategory((prev) => (prev === cat ? '' : cat))
                  }
                  style={[
                    styles.countChip,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : theme.colors.background,
                      borderColor: active
                        ? theme.colors.primary
                        : theme.colors.border,
                      borderRadius: theme.radius.pill,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : theme.colors.textPrimary,
                      fontSize: 11,
                      fontWeight: '600',
                    }}
                  >
                    {cat.replace('_', ' ')} ({cnt})
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </SMSCard>

      {firstPageQuery.isLoading ? (
        <View style={styles.list}>
          <SMSSkeletonCard />
          <SMSSkeletonCard />
        </View>
      ) : firstPageQuery.isError ? (
        <SMSErrorState
          title="Unable to load activity timeline"
          message={normalizeApiError(firstPageQuery.error).message}
          retryLabel="Retry"
          onRetry={() => void firstPageQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <SMSCard variant="outlined">
          <SMSEmptyState
            icon={<Clock size={24} color={theme.colors.textMuted} />}
            title="No timeline events recorded"
            description="Packages, redemptions, notes, tags, and profile merges appear here chronologically."
          />
        </SMSCard>
      ) : (
        <View style={styles.list}>
          {items.map((ev) => {
            const hasAmount =
              ev.eventAmount !== null && ev.eventAmount !== undefined;
            const formattedAmt = hasAmount
              ? formatMoney(
                  ev.eventAmount,
                  ev.currencyCode || 'INR',
                  ev.currencyDecimalPlaces === 0 ? 0 : 2,
                )
              : null;
            const isConfidential = ev.sensitivityTier === 'managers_only';

            return (
              <SMSCard
                key={ev.id}
                variant="outlined"
                style={[styles.eventCard, ev.isVoided ? { opacity: 0.72 } : null]}
              >
                <View style={styles.eventTopRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: ev.isVoided
                          ? theme.colors.warningSoft
                          : theme.colors.primarySoft,
                        borderRadius: theme.radius.lg,
                      },
                    ]}
                  >
                    {renderEventIcon(
                      ev.eventType,
                      ev.isVoided ? theme.colors.warning : theme.colors.primary,
                    )}
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <Text
                      style={{
                        color: ev.isVoided
                          ? theme.colors.textMuted
                          : theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 13,
                        textDecorationLine: ev.isVoided ? 'line-through' : 'none',
                      }}
                    >
                      {ev.eventSummary}
                    </Text>

                    <View style={styles.badgesRow}>
                      {ev.isVoided ? (
                        <SMSBadge
                          label="Reversed / Voided"
                          variant="warning"
                          size="sm"
                        />
                      ) : null}
                      {isConfidential ? (
                        <View style={styles.lockRow}>
                          <Lock size={11} color={theme.colors.danger} />
                          <SMSBadge
                            label="Managers Only"
                            variant="danger"
                            size="sm"
                          />
                        </View>
                      ) : null}
                      {formattedAmt ? (
                        <SMSBadge
                          label={
                            ev.eventType === 'refund_issued'
                              ? `Refund ${formattedAmt}`
                              : formattedAmt
                          }
                          variant={
                            ev.eventType === 'refund_issued'
                              ? 'warning'
                              : 'success'
                          }
                          size="sm"
                        />
                      ) : null}
                    </View>

                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {new Date(ev.occurredAt).toLocaleString()}
                      {ev.branch?.name ? ` • ${ev.branch.name}` : ''}
                      {ev.actor?.displayName
                        ? ` • By ${ev.actor.displayName}`
                        : ''}
                    </Text>
                    {ev.isVoided && ev.voidReason ? (
                      <Text style={{ color: theme.colors.warning, fontSize: 11 }}>
                        Reason: {ev.voidReason}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {ev.canExpand ? (
                  <View style={styles.detailBtnRow}>
                    <SMSButton
                      title="Details"
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye size={13} color={theme.colors.primary} />}
                      onPress={() => void handleOpenDetails(ev)}
                    />
                  </View>
                ) : null}
              </SMSCard>
            );
          })}

          {hasMore ? (
            <SMSButton
              title="Load Older Activity"
              variant="outline"
              loading={isLoadingMore}
              rightIcon={<ChevronRight size={15} color={theme.colors.primary} />}
              onPress={() => void handleLoadOlder()}
              fullWidth
            />
          ) : null}
        </View>
      )}

      <SMSModal
        visible={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="Timeline Event Source Details"
        footer={
          <SMSButton
            title="Close"
            variant="secondary"
            onPress={() => setDetailModalOpen(false)}
            fullWidth
          />
        }
      >
        {detailLoading ? (
          <SMSSkeletonCard />
        ) : detailError ? (
          <SMSErrorState title="Access Restricted" message={detailError} />
        ) : detailData ? (
          <View style={{ gap: 12 }}>
            <View
              style={[
                styles.sourceBox,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                {detailData.event?.eventSummary}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Occurred:{' '}
                {detailData.event?.occurredAt
                  ? new Date(detailData.event.occurredAt).toLocaleString()
                  : '—'}
              </Text>
            </View>

            {detailData.sourceRecord || detailData.sourceDetail ? (
              <View style={{ gap: 6 }}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 11,
                  }}
                >
                  VERIFIED SOURCE RECORD
                </Text>
                {Object.entries(
                  detailData.sourceRecord || detailData.sourceDetail || {},
                ).map(([k, v]) => {
                  if (v === null || v === undefined || typeof v === 'object') {
                    return null;
                  }
                  return (
                    <View
                      key={k}
                      style={[
                        styles.kvRow,
                        { borderBottomColor: theme.colors.border },
                      ]}
                    >
                      <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                        {k}
                      </Text>
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: 12,
                          fontWeight: '600',
                          flex: 1,
                          textAlign: 'right',
                        }}
                      >
                        {String(v)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                No extra source details available.
              </Text>
            )}
          </View>
        ) : null}
      </SMSModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  filterCard: { gap: 10 },
  dateRow: { flexDirection: 'row', gap: 10 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  countChip: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  list: { gap: 10 },
  eventCard: { gap: 8 },
  eventTopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconCircle: { padding: 8 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailBtnRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  sourceBox: { borderWidth: 1, padding: 10, gap: 4 },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
});
