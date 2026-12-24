import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSSearchInput } from '@/components/forms';
import { SMSErrorState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSCheckbox,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSModal,
  SMSSkeletonCard,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import {
  DEFAULT_CUSTOMER_PAGE_LIMIT,
  useCrmMutations,
  useCrmSegmentDetail,
  useCustomersList,
  useInfiniteCrmSegmentMembers,
} from '../hooks/useCustomers';

export function SegmentDetailScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { segmentId } = useLocalSearchParams<{ segmentId: string }>();
  const { user } = useAuth();
  const { can, isSuperAdmin } = usePermission();
  const { selectedOrganization } = useBranch();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;

  const canRecalc = can('customer_crm.segments_recalculate');
  const canManageMembers = can('customer_crm.segments_members_manage');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [removeTarget, setRemoveTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const segmentQuery = useCrmSegmentDetail(segmentId, effectiveOrgId);
  const membersQuery = useInfiniteCrmSegmentMembers(
    segmentId,
    { search: debouncedSearch, limit: DEFAULT_CUSTOMER_PAGE_LIMIT },
    effectiveOrgId,
  );
  const pickerCustomersQuery = useCustomersList(
    { search: pickerSearch.trim(), status: 'active', page: 1, limit: 50 },
    addModalOpen ? effectiveOrgId : null,
  );
  const mutations = useCrmMutations(effectiveOrgId);

  const seg = segmentQuery.data;
  const isDynamic = seg?.segmentType === 'dynamic_rule';
  const members = useMemo(
    () => membersQuery.data?.pages.flatMap((p) => p.items ?? []) ?? [],
    [membersQuery.data],
  );
  const totalCount =
    membersQuery.data?.pages?.[0]?.pagination?.totalRecords ?? members.length;
  const pickerCandidates = pickerCustomersQuery.data?.items ?? [];

  const toggleCandidate = (custId: string) => {
    setSelectedIds((prev) =>
      prev.includes(custId)
        ? prev.filter((id) => id !== custId)
        : prev.length >= 200
          ? prev
          : [...prev, custId],
    );
  };

  const handleBulkAddSubmit = async () => {
    if (!seg || selectedIds.length === 0) return;
    await mutations.addSegmentMembers.mutateAsync({
      segmentId: seg.id,
      customerIds: selectedIds,
    });
    setAddModalOpen(false);
    setSelectedIds([]);
  };

  const headerAction = seg ? (
    isDynamic && canRecalc ? (
      <SMSButton
        title="Recalc"
        size="sm"
        variant="secondary"
        leftIcon={<RefreshCw size={13} color={theme.colors.primary} />}
        loading={mutations.recalculateSegment.isPending}
        onPress={() => void mutations.recalculateSegment.mutateAsync(seg.id)}
      />
    ) : !isDynamic && canManageMembers ? (
      <SMSButton
        title="Add"
        size="sm"
        variant="secondary"
        leftIcon={<UserPlus size={13} color={theme.colors.primary} />}
        onPress={() => {
          setSelectedIds([]);
          setPickerSearch('');
          setAddModalOpen(true);
        }}
      />
    ) : undefined
  ) : undefined;

  const listHeader = seg ? (
    <View style={{ gap: 12, marginBottom: 4 }}>
      {seg.needsReview ? (
        <SMSCard
          variant="outlined"
          style={{
            borderColor: theme.colors.warning,
            backgroundColor: theme.colors.warningSoft,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} color={theme.colors.warning} />
          <Text style={{ flex: 1, color: theme.colors.warning, fontSize: 12 }}>
            Rule Review Required:{' '}
            {seg.reviewReason ||
              'Update outdated rule criteria before next recalculation.'}
          </Text>
        </SMSCard>
      ) : null}

      {isDynamic ? (
        <SMSCard
          variant="outlined"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <Lock size={14} color={theme.colors.primary} />
          <Text style={{ flex: 1, color: theme.colors.textMuted, fontSize: 12 }}>
            Dynamic segment memberships are read-only and updated automatically
            during rule recalculation.
          </Text>
        </SMSCard>
      ) : null}

      <View style={styles.kpiRow}>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Audience Size
          </Text>
          <Text style={[styles.kpiVal, { color: theme.colors.textPrimary }]}>
            {seg.computedSize}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
            Marketable
          </Text>
          <Text style={[styles.kpiVal, { color: theme.colors.success }]}>
            {seg.marketableSize}
          </Text>
        </SMSCard>
      </View>

      <SMSSearchInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search segment members by name, code, phone..."
      />
    </View>
  ) : null;

  return (
    <RoutePermissionGate
      title="Segment Details"
      onBackPress={() => router.back()}
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'customer_crm.segments_view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        header={
          <AppHeader
            title={seg?.name || 'Customer Segment'}
            subtitle={seg?.description || 'Audience membership breakdown'}
            onBackPress={() => router.back()}
            rightAction={headerAction}
          />
        }
      >

        {segmentQuery.isLoading ? (
          <View style={{ padding: 16, gap: 12 }}>
            <SMSSkeletonCard />
            <SMSSkeletonCard />
          </View>
        ) : segmentQuery.isError ? (
          <View style={{ padding: 16 }}>
            <SMSErrorState
              title="Unable to load customer segment"
              message={normalizeApiError(segmentQuery.error).message}
              retryLabel="Retry"
              onRetry={() => void segmentQuery.refetch()}
            />
          </View>
        ) : (
          <SMSInfiniteList
            testID="segment-members-infinite-list"
            data={members}
            keyExtractor={(row, idx) => row.customer?.id || String(idx)}
            listHeader={listHeader}
            renderItem={({ item: row }) => (
              <SMSCard
                variant="elevated"
                onPress={() => {
                  if (row.customer?.id) {
                    router.push({
                      pathname: '/(staff)/customers/[id]',
                      params: { id: row.customer.id },
                    });
                  }
                }}
                style={{ gap: 6 }}
              >
                <View style={styles.between}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontWeight: '700',
                        fontSize: 14,
                      }}
                    >
                      {row.customer?.fullName}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {row.customer?.customerCode} •{' '}
                      {row.customer?.email ||
                        row.customer?.phone ||
                        row.customer?.phoneNumber ||
                        'No contact'}
                    </Text>
                  </View>

                  {!isDynamic && canManageMembers ? (
                    <SMSIconButton
                      accessibilityLabel={`Remove ${row.customer?.fullName}`}
                      icon={<Trash2 size={16} color={theme.colors.danger} />}
                      onPress={() =>
                        setRemoveTarget({
                          id: row.customer?.id,
                          name: row.customer?.fullName,
                        })
                      }
                    />
                  ) : null}
                </View>

                <View style={styles.between}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {row.customer?.registeredBranch?.name || 'Organization Wide'}
                  </Text>
                  <SMSBadge
                    label={
                      row.customer?.marketingOptIn ? 'Opted In' : 'Opted Out'
                    }
                    variant={
                      row.customer?.marketingOptIn ? 'success' : 'warning'
                    }
                    size="sm"
                  />
                </View>
              </SMSCard>
            )}
            isLoading={membersQuery.isLoading}
            isError={membersQuery.isError}
            error={membersQuery.error}
            isRefetching={membersQuery.isRefetching}
            isFetchingNextPage={membersQuery.isFetchingNextPage}
            isFetchNextPageError={membersQuery.isFetchNextPageError}
            hasNextPage={Boolean(membersQuery.hasNextPage)}
            totalCount={totalCount}
            onLoadMore={() => {
              if (
                membersQuery.hasNextPage &&
                !membersQuery.isFetchingNextPage
              ) {
                void membersQuery.fetchNextPage();
              }
            }}
            onRefresh={() => void membersQuery.refetch()}
            onRetryNextPage={() => void membersQuery.fetchNextPage()}
            emptyTitle="No Customers in Segment"
            emptyDescription="No matching customers belong to this audience yet."
          />
        )}

        <SMSModal
          visible={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title={`Bulk Add to ${seg?.name ?? 'Segment'}`}
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setAddModalOpen(false)}
                style={styles.modalBtn}
              />
              <SMSButton
                title={`Add (${selectedIds.length})`}
                disabled={selectedIds.length === 0}
                loading={mutations.addSegmentMembers.isPending}
                leftIcon={<Plus size={14} color="#FFFFFF" />}
                onPress={() => void handleBulkAddSubmit()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={{ gap: 10 }}>
            <SMSSearchInput
              value={pickerSearch}
              onChangeText={setPickerSearch}
              placeholder="Search active customers..."
            />
            {pickerCandidates.map((c) => {
              const checked = selectedIds.includes(c.id);
              return (
                <SMSCard
                  key={c.id}
                  variant="outlined"
                  onPress={() => toggleCandidate(c.id)}
                  style={{ gap: 6 }}
                >
                  <SMSCheckbox
                    checked={checked}
                    onChange={() => toggleCandidate(c.id)}
                    label={`${c.fullName} (${c.customerCode})`}
                  />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {c.email || c.phoneNumber || 'No contact'}
                  </Text>
                </SMSCard>
              );
            })}
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          visible={Boolean(removeTarget)}
          onCancel={() => setRemoveTarget(null)}
          onConfirm={() => {
            if (!seg || !removeTarget) return;
            void mutations.removeSegmentMember
              .mutateAsync({ segmentId: seg.id, customerId: removeTarget.id })
              .then(() => setRemoveTarget(null));
          }}
          title="Remove Segment Member"
          message={`Remove "${removeTarget?.name ?? ''}" from this manual segment?`}
          confirmLabel="Remove"
          destructive
          loading={mutations.removeSegmentMember.isPending}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: { flex: 1, padding: 10, gap: 4 },
  kpiVal: { fontSize: 18, fontWeight: '800' },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
