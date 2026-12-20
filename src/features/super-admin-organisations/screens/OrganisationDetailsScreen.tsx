import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building2,
  CreditCard,
  Edit,
  Globe,
  Mail,
  MapPin,
  Phone,
  Power,
  Settings2,
  Store,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus, usePermission, useToast } from '@/hooks';
import { useBranchStore } from '@/store/branchStore';
import { normalizeApiError } from '@/lib/api/errors';
import {
  SMSAvatar,
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSEmptyState,
  SMSErrorState,
  SMSHeader,
  SMSLoading,
  SMSScreen,
  SMSTabs,
} from '@/components';
import {
  useDeleteOrganisationMutation,
  useSuperAdminOrganisationDetailsQuery,
  useUpdateOrganisationStatusMutation,
} from '../api/superAdminOrganisation.queries';
import {
  DeleteOrganisationModal,
  StatusChangeModal,
} from '../components/OrganisationStatusModals';

type DetailsTabKey = 'overview' | 'branches' | 'users';

export function OrganisationDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();
  const { can } = usePermission();

  const canEditOrg = can('organizations.edit');
  const canDeleteOrg = can('organizations.delete');

  const [activeTab, setActiveTab] = useState<DetailsTabKey>('overview');
  const [statusTarget, setStatusTarget] = useState<'active' | 'inactive' | 'suspended' | null>(
    null,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);

  const detailsQuery = useSuperAdminOrganisationDetailsQuery(id, Boolean(id));
  const updateStatusMutation = useUpdateOrganisationStatusMutation();
  const deleteMutation = useDeleteOrganisationMutation();

  const org = detailsQuery.data;

  const handleConfirmStatus = async (nextStatus: 'active' | 'inactive' | 'suspended') => {
    if (!org) return;
    try {
      const res = await updateStatusMutation.mutateAsync({
        organisationId: org.id,
        status: nextStatus,
      });
      setStatusTarget(null);
      showToast({
        variant: 'success',
        title: 'Status Updated',
        message: res.message || `Organisation ${nextStatus} successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({ variant: 'error', title: 'Update Failed', message: normalized.message });
    }
  };

  const handleConfirmDelete = async () => {
    if (!org) return;
    try {
      await deleteMutation.mutateAsync(org.id);
      setDeleteOpen(false);
      showToast({
        variant: 'success',
        title: 'Organisation Deleted',
        message: 'Organisation soft-deleted.',
      });
      router.replace('/(staff)/organisations' as never);
    } catch (err) {
      const normalized = normalizeApiError(err);
      showToast({ variant: 'error', title: 'Delete Failed', message: normalized.message });
    }
  };

  if (detailsQuery.isLoading) {
    return (
      <SMSScreen
        safeTop={false}
        header={<SMSHeader title="Organisation Profile" onBackPress={() => router.back()} />}
      >
        <SMSLoading fullScreen label="Loading organisation profile..." />
      </SMSScreen>
    );
  }

  if (detailsQuery.isError || !org) {
    return (
      <SMSScreen
        safeTop={false}
        header={<SMSHeader title="Organisation Profile" onBackPress={() => router.back()} />}
      >
        <SMSErrorState
          title="Organisation Not Found"
          message={
            detailsQuery.error
              ? normalizeApiError(detailsQuery.error).message
              : 'The requested organisation could not be retrieved.'
          }
          retryLabel="Retry"
          onRetry={() => {
            void detailsQuery.refetch();
          }}
        />
      </SMSScreen>
    );
  }

  const owner = org.users?.[0];
  const address = org.organizationAddresses?.[0];
  const sub = org.subscription;
  const stats = org.stats ?? {
    totalBranches: org.branches?.length ?? 0,
    totalUsers: org.users?.length ?? 0,
    totalStaff: 0,
    totalCustomers: 0,
    totalAppointments: 0,
  };

  return (
    <SMSScreen
      scrollable
      safeTop={false}
      isOffline={isOffline}
      header={
        <SMSHeader
          title={org.name}
          subtitle={`${org.code} • ${org.businessType.replace('_', ' ')}`}
          onBackPress={() => router.back()}
        />
      }
    >
      <View style={styles.root}>
        {/* Identity Header Card */}
        <SMSCard variant="elevated">
          <View style={styles.heroRow}>
            <SMSAvatar name={org.name} size="lg" goldRing />
            <View style={styles.heroMeta}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.lg,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {org.name}
              </Text>
              <View style={styles.badgeWrap}>
                <SMSBadge label={org.code} variant="neutral" size="sm" />
                <SMSBadge
                  label={org.status}
                  variant={
                    org.status === 'active'
                      ? 'success'
                      : org.status === 'suspended'
                        ? 'warning'
                        : 'danger'
                  }
                  size="sm"
                  showDot
                />
                <SMSBadge
                  label={
                    org.operatingMode === 'CENTRAL_MARKETPLACE'
                      ? 'Central Marketplace'
                      : 'Individual Website'
                  }
                  variant="primary"
                  size="sm"
                />
              </View>
            </View>
          </View>

          {canEditOrg || canDeleteOrg ? (
            <View style={styles.actionButtons}>
              {canEditOrg ? (
                <>
                  <SMSButton
                    testID="org-details-setup-button"
                    title="Complete Setup"
                    size="sm"
                    leftIcon={<Settings2 size={15} color={theme.colors.onPrimary} />}
                    onPress={() =>
                      router.push(
                        `/(onboarding)/business?mode=edit&organizationId=${org.id}` as never,
                      )
                    }
                  />
                  <SMSButton
                    testID="org-details-edit-button"
                    title="Edit"
                    size="sm"
                    variant="secondary"
                    leftIcon={<Edit size={15} color={theme.colors.primary} />}
                    onPress={() => router.push(`/(staff)/organisations/${org.id}/edit` as never)}
                  />
                  {org.status === 'active' ? (
                    <SMSButton
                      title="Deactivate"
                      size="sm"
                      variant="outline"
                      leftIcon={<Power size={15} color={theme.colors.danger} />}
                      onPress={() => setStatusTarget('inactive')}
                    />
                  ) : (
                    <SMSButton
                      title="Activate"
                      size="sm"
                      variant="outline"
                      leftIcon={<Power size={15} color={theme.colors.success} />}
                      onPress={() => setStatusTarget('active')}
                    />
                  )}
                </>
              ) : null}
              {canDeleteOrg ? (
                <SMSButton
                  title="Delete"
                  size="sm"
                  variant="ghost"
                  leftIcon={<Trash2 size={15} color={theme.colors.danger} />}
                  onPress={() => setDeleteOpen(true)}
                />
              ) : null}
            </View>
          ) : null}
        </SMSCard>

        {/* Stats Strip */}
        <View style={styles.statsGrid}>
          {[
            { label: 'Branches', value: stats.totalBranches },
            { label: 'Users', value: stats.totalUsers },
            { label: 'Staff', value: stats.totalStaff },
            { label: 'Customers', value: stats.totalCustomers },
            { label: 'Bookings', value: stats.totalAppointments },
          ].map((stat) => (
            <SMSCard key={stat.label} variant="outlined" style={styles.statCard}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700' }}>
                {stat.label.toUpperCase()}
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 18,
                  fontWeight: '800',
                  marginTop: 2,
                }}
              >
                {stat.value}
              </Text>
            </SMSCard>
          ))}
        </View>

        {/* Section Tabs */}
        <SMSTabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'overview', label: 'Overview' },
            { key: 'branches', label: 'Branches', badgeCount: org.branches?.length ?? 0 },
            { key: 'users', label: 'Users', badgeCount: org.users?.length ?? 0 },
          ]}
        />

        {activeTab === 'overview' ? (
          <View style={styles.tabStack}>
            <SMSCard variant="elevated">
              <View style={styles.cardHeader}>
                <Building2 size={17} color={theme.colors.primary} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  Organisation Overview
                </Text>
              </View>
              <View style={styles.infoRows}>
                <View style={styles.infoRow}>
                  {org.operatingMode === 'CENTRAL_MARKETPLACE' ? (
                    <Store size={15} color={theme.colors.primary} />
                  ) : (
                    <Globe size={15} color={theme.colors.primary} />
                  )}
                  <Text style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 13 }}>
                    {org.operatingMode === 'CENTRAL_MARKETPLACE'
                      ? `Central Marketplace (${org.marketplaceListingStatus ?? 'draft'})`
                      : 'Individual Salon Website & Direct Booking Portal'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Mail size={15} color={theme.colors.textMuted} />
                  <Text style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 13 }}>
                    {org.email ?? 'N/A'}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <Phone size={15} color={theme.colors.textMuted} />
                  <Text style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 13 }}>
                    {org.phone ?? 'N/A'}
                  </Text>
                </View>
                {address?.addressLine1 ? (
                  <View style={styles.infoRow}>
                    <MapPin size={15} color={theme.colors.textMuted} />
                    <Text style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 13 }}>
                      {`${address.addressLine1}, ${address.city ?? ''}, ${address.state ?? ''}, ${address.country ?? ''} - ${address.postalCode ?? ''}`}
                    </Text>
                  </View>
                ) : null}
              </View>
            </SMSCard>

            <SMSCard variant="elevated">
              <View style={styles.cardHeader}>
                <UserCheck size={17} color={theme.colors.success} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  Organisation Owner
                </Text>
              </View>
              {owner ? (
                <View style={styles.infoRows}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                    {owner.displayName}
                  </Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                    {owner.email}
                  </Text>
                  {owner.phoneNumber ? (
                    <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                      {owner.phoneNumber}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
                  No owner assigned
                </Text>
              )}
            </SMSCard>

            <SMSCard variant="elevated">
              <View style={styles.cardHeader}>
                <CreditCard size={17} color={theme.colors.gold} />
                <Text style={[styles.cardTitle, { color: theme.colors.textPrimary }]}>
                  Subscription Details
                </Text>
              </View>
              <View style={styles.subTop}>
                <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 16 }}>
                  {sub?.planName ?? 'Basic'} Plan
                </Text>
                <SMSBadge label={sub?.status ?? 'active'} variant="primary" size="sm" />
              </View>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 6 }}>
                Max Branches: {sub?.maxBranches ?? 1} • Max Users: {sub?.maxUsers ?? 5}
              </Text>
            </SMSCard>
          </View>
        ) : null}

        {activeTab === 'branches' ? (
          <SMSCard variant="elevated">
            <View style={{ marginBottom: 12 }}>
              <SMSButton
                testID="org-details-manage-branches-button"
                title="Manage Organisation Branches"
                size="sm"
                variant="secondary"
                leftIcon={<Store size={14} color={theme.colors.primary} />}
                onPress={() => {
                  void useBranchStore.getState().setSelectedOrganization({
                    id: org.id,
                    name: org.name,
                    slug: org.slug,
                    status: org.status,
                  });
                  router.push('/(staff)/branches' as never);
                }}
              />
            </View>
            {!org.branches?.length ? (
              <SMSEmptyState
                title="No Branches Yet"
                description="This organisation has not added any branches yet."
              />
            ) : (
              <View style={styles.listRows}>
                {org.branches.map((branch) => (
                  <View
                    key={branch.id}
                    style={[styles.listRow, { borderBottomColor: theme.colors.borderSubtle }]}
                  >
                    <View style={styles.listRowText}>
                      <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                        {branch.name}
                      </Text>
                      <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                        Code: {branch.code} • {branch.branchType ?? 'standard'}
                      </Text>
                    </View>
                    <SMSBadge
                      label={branch.status}
                      variant={branch.status === 'active' ? 'success' : 'neutral'}
                      size="sm"
                    />
                  </View>
                ))}
              </View>
            )}
          </SMSCard>
        ) : null}

        {activeTab === 'users' ? (
          <SMSCard variant="elevated">
            {!org.users?.length ? (
              <SMSEmptyState
                title="No Users Yet"
                description="No users are assigned to this organisation."
              />
            ) : (
              <View style={styles.listRows}>
                {org.users.map((u) => {
                  const roleName = u.userRolesAssignedToMe?.[0]?.role?.name ?? 'Staff';
                  return (
                    <View
                      key={u.id}
                      style={[styles.listRow, { borderBottomColor: theme.colors.borderSubtle }]}
                    >
                      <View style={styles.listRowText}>
                        <Text style={{ color: theme.colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                          {u.displayName}
                        </Text>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                          {u.email}
                        </Text>
                      </View>
                      <SMSBadge label={roleName} variant="primary" size="sm" />
                    </View>
                  );
                })}
              </View>
            )}
          </SMSCard>
        ) : null}

        <StatusChangeModal
          visible={Boolean(statusTarget)}
          organisation={org}
          targetStatus={statusTarget}
          loading={updateStatusMutation.isPending}
          onCancel={() => setStatusTarget(null)}
          onConfirm={(next) => {
            void handleConfirmStatus(next);
          }}
        />

        <DeleteOrganisationModal
          visible={deleteOpen}
          organisation={org}
          loading={deleteMutation.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
        />
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
    paddingBottom: 24,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroMeta: {
    flex: 1,
    gap: 6,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statCard: {
    minWidth: '30%',
    flexGrow: 1,
  },
  tabStack: {
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  infoRows: {
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listRows: {
    gap: 4,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  listRowText: {
    flex: 1,
  },
});
