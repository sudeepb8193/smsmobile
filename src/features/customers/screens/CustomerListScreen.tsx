import { useEffect, useMemo, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  Building2,
  Download,
  GitMerge,
  Layers,
  Mail,
  MoreVertical,
  Phone,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  useAuth,
  useBranch,
  usePermission,
  useToast,
} from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import { RoutePermissionGate } from '@/features/auth';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { customersApi } from '../api/customers.api';
import { CustomerActionSheet } from '../components/CustomerActionSheet';
import { QuickAddCustomerModal } from '../components/QuickAddCustomerModal';
import {
  DEFAULT_CUSTOMER_PAGE_LIMIT,
  useCustomerBranchesLookup,
  useCustomerMutations,
  useInfiniteCustomersList,
} from '../hooks/useCustomers';
import type { CustomerRecord } from '../types';
import { getSourceLabel, getStatusBadgeMeta } from '../utils/customerHelpers';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'do_not_contact', label: 'Do Not Contact' },
];

const SOURCE_FILTER_OPTIONS = [
  { value: '', label: 'All Sources' },
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'front_desk', label: 'Front Desk' },
  { value: 'online_portal', label: 'Online Portal' },
  { value: 'mobile_app', label: 'Mobile App' },
  { value: 'import', label: 'Import' },
  { value: 'referral', label: 'Referral' },
  { value: 'lead_conversion', label: 'Lead Conversion' },
];

const MARKETING_FILTER_OPTIONS = [
  { value: '', label: 'All Marketing Consent' },
  { value: 'true', label: 'Opted In' },
  { value: 'false', label: 'Opted Out' },
];

function CustomerDirectoryCard({
  customer,
  onPress,
  onOpenMenu,
}: {
  customer: CustomerRecord;
  onPress: () => void;
  onOpenMenu: () => void;
}) {
  const theme = useSmsTheme();
  const statusMeta = getStatusBadgeMeta(customer.status);
  const directTags = customer.customerTags ?? [];
  const legacyTags = (customer.customerTagAssignments ?? []).map((a) => ({
    id: a.id || a.tag?.id || '',
    tagName: a.tag?.tagName || a.tag?.name || '',
  }));
  const tags = directTags.length > 0 ? directTags : legacyTags;
  const hasAllergies = Boolean(
    customer.hasAllergies || customer.customerPreferences?.allergyNotes,
  );
  const optIn = Boolean(
    customer.marketingOptIn ?? customer.customerPreferences?.marketingOptIn,
  );

  return (
    <SMSCard
      testID={`customer-card-${customer.id}`}
      variant="elevated"
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.cardTopRow}>
        <View style={styles.cardIdentity}>
          <SMSAvatar
            name={customer.fullName}
            uri={customer.profilePhotoUrl}
            size="md"
          />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={styles.nameRow}>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textPrimary,
                  fontWeight: '700',
                  fontSize: 15,
                  flexShrink: 1,
                }}
              >
                {customer.fullName}
              </Text>
              {hasAllergies ? (
                <AlertTriangle size={14} color={theme.colors.danger} />
              ) : null}
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {customer.customerCode} • {getSourceLabel(customer.registrationSource)}
            </Text>
          </View>
        </View>

        <SMSIconButton
          testID={`customer-menu-${customer.id}`}
          accessibilityLabel={`Actions for ${customer.fullName}`}
          icon={<MoreVertical size={18} color={theme.colors.textSecondary} />}
          onPress={onOpenMenu}
        />
      </View>

      <View style={styles.badgeWrap}>
        <SMSBadge label={statusMeta.label} variant={statusMeta.variant} size="sm" />
        <SMSBadge
          label={optIn ? 'Opted In' : 'Opted Out'}
          variant={optIn ? 'success' : 'neutral'}
          size="sm"
        />
        {customer.userId ? (
          <SMSBadge label="Portal Linked" variant="primary" size="sm" />
        ) : null}
      </View>

      <View style={styles.contactBlock}>
        <View style={styles.contactRow}>
          <Phone size={12} color={theme.colors.textMuted} />
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            {customer.phoneNormalized ||
              customer.phoneNumber ||
              'No phone number'}
          </Text>
        </View>
        {customer.email ? (
          <View style={styles.contactRow}>
            <Mail size={12} color={theme.colors.textMuted} />
            <Text
              numberOfLines={1}
              style={{ color: theme.colors.textMuted, fontSize: 12, flex: 1 }}
            >
              {customer.email}
            </Text>
          </View>
        ) : null}
        <View style={styles.contactRow}>
          <Building2 size={12} color={theme.colors.textMuted} />
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            {customer.registeredBranch?.name || 'All Branches'}
          </Text>
        </View>
      </View>

      {tags.length > 0 ? (
        <View style={styles.tagsWrap}>
          {tags.slice(0, 4).map((t, idx) => (
            <SMSBadge
              key={t.id || String(idx)}
              label={t.tagName}
              variant="primary"
              size="sm"
            />
          ))}
          {tags.length > 4 ? (
            <SMSBadge
              label={`+${tags.length - 4}`}
              variant="neutral"
              size="sm"
            />
          ) : null}
        </View>
      ) : null}
    </SMSCard>
  );
}

export function CustomerListScreen() {
  const theme = useSmsTheme();
  const router = useRouter();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { can, isSuperAdmin } = usePermission();
  const {
    organisations,
    selectedOrganization,
    setSelectedOrganization,
    selectedBranch,
  } = useBranch();

  const effectiveOrgId = isSuperAdmin
    ? selectedOrganization?.id ?? user?.organizationId ?? null
    : user?.organizationId ?? null;
  const activeBranchId = selectedBranch?.id ?? '';

  const canCreate = can('customers.create');
  const canEdit = can('customers.update');
  const canDelete = can('customers.delete');
  const canMerge = can('customers.merge');
  const canBlock = can('customers.block');
  const canExport = can('customers.export');
  const canManageSegments = can('customer_crm.segments_view');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [marketingFilter, setMarketingFilter] = useState('');

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<CustomerRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<CustomerRecord | null>(
    null,
  );
  const [statusModalTarget, setStatusModalTarget] =
    useState<CustomerRecord | null>(null);
  const [statusValue, setStatusValue] = useState('active');
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const effectiveBranchFilter = activeBranchId || branchFilter;
  const branchesQuery = useCustomerBranchesLookup(effectiveOrgId);
  const branches = branchesQuery.data ?? [];

  const listQuery = useInfiniteCustomersList(
    {
      limit: DEFAULT_CUSTOMER_PAGE_LIMIT,
      search: debouncedSearch,
      status: statusFilter,
      registrationSource: sourceFilter,
      registeredBranchId: effectiveBranchFilter,
      marketingOptIn: marketingFilter,
    },
    effectiveOrgId,
  );

  const { updateStatus, archiveCustomer } = useCustomerMutations(effectiveOrgId);

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((page) => page.items ?? []) ?? [],
    [listQuery.data],
  );
  const firstPage = listQuery.data?.pages?.[0];
  const totalCount =
    firstPage?.pagination?.totalRecords ??
    firstPage?.summary?.total ??
    items.length;
  const activeCount = firstPage?.summary?.active ?? totalCount;
  const optedInCount = firstPage?.summary?.optedIn ?? 0;

  const statusModalOptions = useMemo(() => {
    const base = [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ];
    if (canBlock) {
      base.push(
        { value: 'blocked', label: 'Blocked' },
        { value: 'do_not_contact', label: 'Do Not Contact' },
      );
    }
    return base;
  }, [canBlock]);

  const handleExportCsv = async () => {
    if (!effectiveOrgId || exporting) return;
    try {
      setExporting(true);
      const csv = await customersApi.exportCustomersCsv(
        {
          search: debouncedSearch,
          status: statusFilter,
          registrationSource: sourceFilter,
          registeredBranchId: effectiveBranchFilter,
          marketingOptIn: marketingFilter,
        },
        effectiveOrgId,
      );
      await Share.share({
        title: `customers-export-${new Date().toISOString().slice(0, 10)}.csv`,
        message: csv,
      });
    } catch (err) {
      showToast({ message: normalizeApiError(err).message, variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmStatus = async () => {
    if (!statusModalTarget) return;
    setStatusError('');
    try {
      await updateStatus.mutateAsync({
        id: statusModalTarget.id,
        payload: {
          status: statusValue,
          reason: statusReason.trim() || undefined,
        },
      });
      setStatusModalTarget(null);
    } catch (err) {
      setStatusError(normalizeApiError(err).message);
    }
  };

  const listHeader = (
    <View style={styles.headerContent}>
      <View style={styles.kpiRow}>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
            Total Directory
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {totalCount}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
            Active
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.success }]}>
            {activeCount}
          </Text>
        </SMSCard>
        <SMSCard variant="outlined" style={styles.kpiCard}>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '600' }}>
            Opted In
          </Text>
          <Text style={[styles.kpiValue, { color: theme.colors.primary }]}>
            {optedInCount}
          </Text>
        </SMSCard>
      </View>

      <View style={styles.quickActionRow}>
        {canCreate ? (
          <SMSButton
            testID="customers-quick-add-button"
            title="Quick Add"
            size="sm"
            variant="outline"
            leftIcon={<UserPlus size={14} color={theme.colors.primary} />}
            onPress={() => setQuickAddOpen(true)}
          />
        ) : null}
        {canManageSegments ? (
          <SMSButton
            testID="customers-segments-button"
            title="Segments"
            size="sm"
            variant="outline"
            leftIcon={<Layers size={14} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/customers/segments' as never)}
          />
        ) : null}
        {canMerge ? (
          <SMSButton
            testID="customers-merge-button"
            title="Merge"
            size="sm"
            variant="outline"
            leftIcon={<GitMerge size={14} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/customers/merge' as never)}
          />
        ) : null}
        {canExport ? (
          <SMSButton
            testID="customers-export-button"
            title={exporting ? 'Exporting...' : 'Export CSV'}
            size="sm"
            variant="outline"
            disabled={exporting}
            leftIcon={<Download size={14} color={theme.colors.primary} />}
            onPress={() => void handleExportCsv()}
          />
        ) : null}
      </View>

      <SMSCard variant="outlined" style={styles.filterCard}>
        <SMSSearchInput
          testID="customers-search-input"
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search name, code, phone, or email..."
        />
        <View style={styles.filterGrid}>
          <View style={styles.filterCell}>
            <SMSDropdown
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTER_OPTIONS}
            />
          </View>
          <View style={styles.filterCell}>
            <SMSDropdown
              label="Source"
              value={sourceFilter}
              onChange={setSourceFilter}
              options={SOURCE_FILTER_OPTIONS}
            />
          </View>
          <View style={styles.filterCell}>
            <SMSDropdown
              label="Consent"
              value={marketingFilter}
              onChange={setMarketingFilter}
              options={MARKETING_FILTER_OPTIONS}
            />
          </View>
          {!activeBranchId && branches.length > 0 ? (
            <View style={styles.filterCell}>
              <SMSDropdown
                label="Branch"
                value={branchFilter}
                onChange={setBranchFilter}
                options={[
                  { value: '', label: 'All Branches' },
                  ...branches.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            </View>
          ) : null}
        </View>
      </SMSCard>
    </View>
  );

  return (
    <RoutePermissionGate
      title="Customers"
      policy={{
        allowedRoles: [
          OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
          OFFICIAL_ROLE_SLUGS.OWNER,
          OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
          OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
          OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
        ],
        requiredPermission: 'customers.view',
      }}
    >
      <SMSScreen
        scrollable={false}
        padded={false}
        header={
          <AppHeader
            title="Customers"
            subtitle="Profiles, loyalty consent & client CRM"
            rightAction={
              canCreate && effectiveOrgId ? (
                <SMSButton
                  testID="customers-create-header-button"
                  title="Add"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus size={14} color={theme.colors.primary} />}
                  onPress={() => router.push('/(staff)/customers/new' as never)}
                />
              ) : undefined
            }
          />
        }
      >

        {isSuperAdmin && !effectiveOrgId ? (
          <View style={styles.orgSelectWrap}>
            <SMSCard variant="elevated" style={{ gap: 12 }}>
              <View style={styles.cardIdentity}>
                <Users size={20} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontWeight: '700',
                    fontSize: 15,
                  }}
                >
                  Select Salon Organization
                </Text>
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Choose an active tenant organization to inspect its customer
                directory and CRM data.
              </Text>
              <SMSDropdown
                label="Active Organization"
                required
                placeholder="Choose organization..."
                value=""
                options={organisations.map((o) => ({
                  value: o.id,
                  label: o.name,
                }))}
                onChange={(id) => {
                  const found = organisations.find((o) => o.id === id);
                  if (found) void setSelectedOrganization(found);
                }}
              />
            </SMSCard>
          </View>
        ) : (
          <SMSInfiniteList
            testID="customers-infinite-list"
            data={items}
            keyExtractor={(item) => item.id}
            listHeader={listHeader}
            renderItem={({ item }) => (
              <CustomerDirectoryCard
                customer={item}
                onPress={() =>
                  router.push({
                    pathname: '/(staff)/customers/[id]',
                    params: { id: item.id },
                  })
                }
                onOpenMenu={() => setActionTarget(item)}
              />
            )}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            error={listQuery.error}
            isRefetching={listQuery.isRefetching}
            isFetchingNextPage={listQuery.isFetchingNextPage}
            isFetchNextPageError={listQuery.isFetchNextPageError}
            hasNextPage={Boolean(listQuery.hasNextPage)}
            totalCount={totalCount}
            onLoadMore={() => {
              if (listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
                void listQuery.fetchNextPage();
              }
            }}
            onRefresh={() => void listQuery.refetch()}
            onRetryNextPage={() => void listQuery.fetchNextPage()}
            emptyTitle="No Customers Found"
            emptyDescription="No matching customer profiles exist in this branch or filter yet."
            emptyActionLabel={canCreate ? 'Add Customer' : undefined}
            onEmptyAction={canCreate ? () => setQuickAddOpen(true) : undefined}
          />
        )}

        <QuickAddCustomerModal
          visible={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          branches={branches}
          defaultBranchId={activeBranchId}
          orgId={effectiveOrgId}
          onOpenCustomer={(id) =>
            router.push({
              pathname: '/(staff)/customers/[id]',
              params: { id },
            })
          }
          onCreated={(created) => {
            if (created?.id) {
              router.push({
                pathname: '/(staff)/customers/[id]',
                params: { id: created.id },
              });
            }
          }}
        />

        <CustomerActionSheet
          visible={Boolean(actionTarget)}
          customer={actionTarget}
          onClose={() => setActionTarget(null)}
          onViewProfile={(c) =>
            router.push({
              pathname: '/(staff)/customers/[id]',
              params: { id: c.id },
            })
          }
          onChangeStatus={
            canEdit
              ? (c) => {
                  setStatusModalTarget(c);
                  setStatusValue(c.status || 'active');
                  setStatusReason('');
                  setStatusError('');
                }
              : undefined
          }
          onMergeWith={
            canMerge
              ? (c) =>
                  router.push({
                    pathname: '/(staff)/customers/merge' as never,
                    params: { survivingId: c.id },
                  } as never)
              : undefined
          }
          onArchive={canDelete ? (c) => setArchiveTarget(c) : undefined}
        />

        <SMSModal
          visible={Boolean(statusModalTarget)}
          onClose={() => setStatusModalTarget(null)}
          title={`Update Status — ${statusModalTarget?.fullName ?? ''}`}
          footer={
            <View style={styles.modalFooter}>
              <SMSButton
                title="Cancel"
                variant="outline"
                onPress={() => setStatusModalTarget(null)}
                style={styles.modalBtn}
              />
              <SMSButton
                title="Apply Status"
                loading={updateStatus.isPending}
                onPress={() => void handleConfirmStatus()}
                style={styles.modalBtn}
              />
            </View>
          }
        >
          <View style={styles.modalBody}>
            {statusError ? (
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {statusError}
              </Text>
            ) : null}
            <SMSDropdown
              label="Account Status"
              required
              value={statusValue}
              onChange={setStatusValue}
              options={statusModalOptions}
            />
            <SMSInput
              label="Reason / Compliance Note"
              placeholder="Optional note for status audit history..."
              maxLength={255}
              value={statusReason}
              onChangeText={setStatusReason}
            />
          </View>
        </SMSModal>

        <SMSConfirmationDialog
          visible={Boolean(archiveTarget)}
          onCancel={() => setArchiveTarget(null)}
          onConfirm={() => {
            if (!archiveTarget) return;
            void archiveCustomer
              .mutateAsync(archiveTarget.id)
              .then(() => setArchiveTarget(null));
          }}
          title="Archive Customer Profile?"
          message={`Are you sure you want to archive ${archiveTarget?.fullName ?? ''} (${archiveTarget?.customerCode ?? ''})? Records with active service package credits or open bookings are automatically protected by backend guards.`}
          confirmLabel="Archive Profile"
          destructive
          loading={archiveCustomer.isPending}
        />
      </SMSScreen>
    </RoutePermissionGate>
  );
}

const styles = StyleSheet.create({
  headerContent: { gap: 12, marginBottom: 4 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: { flex: 1, padding: 10, gap: 4 },
  kpiValue: { fontSize: 18, fontWeight: '800' },
  quickActionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterCard: { gap: 10 },
  filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterCell: { width: '48%' },
  orgSelectWrap: { padding: 16 },
  card: { gap: 10 },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  contactBlock: { gap: 4 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modalBody: { gap: 12 },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
