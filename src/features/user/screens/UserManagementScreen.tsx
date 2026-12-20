import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, useNetworkStatus, useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SelectField, SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { UserCard } from '../components/UserCard';
import { InviteUserModal } from '../components/InviteUserModal';
import { EditUserModal } from '../components/EditUserModal';
import { ChangeStatusModal } from '../components/ChangeStatusModal';
import { AddRoleModal } from '../components/AddRoleModal';
import { BulkRoleAssignModal } from '../components/BulkRoleAssignModal';
import { DeleteUserModal } from '../components/DeleteUserModal';
import { extractDeleteBlockers, useUserManagement } from '../hooks/useUser';
import type { UserStatusValue, UserSummary } from '../types';

export function UserManagementScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const { showToast } = useToast();
  const { organisations, selectedOrganization, setSelectedOrganization } = useBranch();

  const {
    currentUser,
    canCreateUser,
    canEditUser,
    canDeleteUser,
    canManageRoles,
    isSuperAdmin,
    effectiveOrgName,

    users,
    totalCount,
    activeCount,
    pendingCount,
    expiredCount,
    availableRoles,
    availableBranches,

    loading,
    isRefetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    isError,
    error,
    loadMore,
    retryNextPage,
    refetchUsers,

    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    branchFilter,
    setBranchFilter,
    statusFilterOptions,
    roleFilterOptions,
    branchFilterOptions,
    handleResetFilters,

    inviteUser,
    isInviting,
    resendInvite,
    resendingUserId,
    updateUser,
    isUpdatingUser,
    deleteUser,
    isDeletingUser,
    assignRole,
    isAssigningRole,
    changeUserStatus,
    isChangingStatus,
    bulkAssignRoles,
    isBulkAssigning,
  } = useUserManagement();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [roleTargetUser, setRoleTargetUser] = useState<UserSummary | null>(null);
  const [statusTargetUser, setStatusTargetUser] = useState<UserSummary | null>(null);
  const [deleteTargetUser, setDeleteTargetUser] = useState<UserSummary | null>(null);
  const [deleteBlockers, setDeleteBlockers] = useState<Record<string, unknown> | null>(
    null,
  );

  const handleConfirmDelete = async () => {
    if (!deleteTargetUser) return;
    setDeleteBlockers(null);
    try {
      await deleteUser(deleteTargetUser.id);
      setDeleteTargetUser(null);
    } catch (err) {
      const blockers = extractDeleteBlockers(err);
      if (blockers) {
        setDeleteBlockers(blockers);
      } else {
        showToast({
          variant: 'error',
          message: isSmsApiError(err) ? err.message : 'Failed to delete user.',
        });
      }
    }
  };

  const renderUserCard = useCallback(
    ({ item }: { item: UserSummary }) => (
      <UserCard
        user={item}
        canEditUser={canEditUser}
        canDeleteUser={canDeleteUser}
        canManageRoles={canManageRoles}
        resendingId={resendingUserId}
        onPress={(target) => router.push(`/(staff)/users/${target.id}` as never)}
        onOpenEdit={setEditingUser}
        onOpenAddRole={setRoleTargetUser}
        onResendInvite={(userId) => {
          void resendInvite(userId).catch(() => undefined);
        }}
        onOpenStatus={setStatusTargetUser}
        onOpenDelete={(target) => {
          setDeleteBlockers(null);
          setDeleteTargetUser(target);
        }}
      />
    ),
    [
      canDeleteUser,
      canEditUser,
      canManageRoles,
      resendInvite,
      resendingUserId,
      router,
    ],
  );

  const listHeader = (
    <View style={styles.headerBlock}>
      {/* Organization context selector for Super Admin */}
      {isSuperAdmin ? (
        <SelectField
          testID="users-super-admin-org-select"
          label="Target Organisation (Super Admin)"
          placeholder="Select salon organisation"
          value={selectedOrganization?.id ?? null}
          options={organisations.map((o) => ({
            label: o.name,
            value: o.id,
            description: o.slug,
          }))}
          onChange={(orgId) => {
            const found = organisations.find((o) => o.id === orgId) ?? null;
            void setSelectedOrganization(found);
          }}
        />
      ) : effectiveOrgName ? (
        <View style={styles.orgBadgeRow}>
          <SMSBadge label={effectiveOrgName} variant="primary" size="sm" />
        </View>
      ) : null}

      {/* 2x2 Summary KPI Strip */}
      <View style={styles.kpiGrid}>
        <SMSCard style={styles.kpiCard}>
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.colors.textSecondary }]}>
              Total Accounts
            </Text>
            <Users size={15} color={theme.colors.primary} />
          </View>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {totalCount}
          </Text>
        </SMSCard>

        <SMSCard style={styles.kpiCard}>
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.colors.textSecondary }]}>
              Active Logins
            </Text>
            <CheckCircle2 size={15} color={theme.colors.success} />
          </View>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {activeCount}
          </Text>
        </SMSCard>

        <SMSCard style={styles.kpiCard}>
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.colors.textSecondary }]}>
              Pending Invites
            </Text>
            <Clock size={15} color={theme.colors.gold} />
          </View>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {pendingCount}
          </Text>
          {expiredCount > 0 ? (
            <Text style={{ color: theme.colors.danger, fontSize: 10 }}>
              {expiredCount} expired
            </Text>
          ) : null}
        </SMSCard>

        <SMSCard style={styles.kpiCard}>
          <View style={styles.kpiTop}>
            <Text style={[styles.kpiLabel, { color: theme.colors.textSecondary }]}>
              Defined Roles
            </Text>
            <Shield size={15} color={theme.colors.primary} />
          </View>
          <Text style={[styles.kpiValue, { color: theme.colors.textPrimary }]}>
            {availableRoles.length}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            {availableBranches.length} branch(es)
          </Text>
        </SMSCard>
      </View>

      {/* Toolbar Actions */}
      <View style={styles.actionBar}>
        <SMSButton
          testID="refresh-users-btn"
          title="Refresh"
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw size={14} color={theme.colors.primary} />}
          onPress={() => void refetchUsers()}
        />
        {canManageRoles ? (
          <SMSButton
            testID="open-bulk-assign-btn"
            title="Bulk Assign"
            variant="secondary"
            size="sm"
            leftIcon={<ShieldCheck size={14} color={theme.colors.primary} />}
            onPress={() => setBulkAssignOpen(true)}
          />
        ) : null}
        {canCreateUser ? (
          <SMSButton
            testID="open-invite-user-btn"
            title="Invite User"
            variant="primary"
            size="sm"
            leftIcon={<UserPlus size={14} color={theme.colors.onPrimary} />}
            onPress={() => setInviteOpen(true)}
          />
        ) : null}
      </View>

      {/* Search & Filters */}
      <SMSCard style={styles.filterCard}>
        <SMSSearchInput
          testID="users-search-input"
          placeholder="Search name, email, phone, or role..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <SMSDropdown
          testID="users-status-filter"
          label="Status"
          options={statusFilterOptions}
          value={statusFilter}
          onChange={(val) => setStatusFilter((val || 'all') as 'all' | UserStatusValue)}
        />

        <View style={styles.twoColFilters}>
          <SMSDropdown
            testID="users-role-filter"
            label="Role"
            options={roleFilterOptions}
            value={roleFilter}
            onChange={setRoleFilter}
            searchable
            containerStyle={styles.filterCol}
          />
          <SMSDropdown
            testID="users-branch-filter"
            label="Branch"
            options={branchFilterOptions}
            value={branchFilter}
            onChange={setBranchFilter}
            searchable
            containerStyle={styles.filterCol}
          />
        </View>
      </SMSCard>
    </View>
  );

  return (
    <SMSScreen
      padded={false}
      isOffline={isOffline}
      header={
        <AppHeader
          testID="user-management-header"
          title="User Management"
          subtitle="Accounts, Invites & Access Control"
          onBackPress={() => router.back()}
          rightAction={
            canCreateUser ? (
              <SMSButton
                testID="header-invite-user-btn"
                title="Invite"
                variant="secondary"
                size="sm"
                leftIcon={<UserPlus size={14} color={theme.colors.primary} />}
                onPress={() => setInviteOpen(true)}
              />
            ) : undefined
          }
        />
      }
    >
      <SMSInfiniteList
        testID="users-infinite-list"
        data={users}
        renderItem={renderUserCard}
        keyExtractor={(u) => u.id}
        isLoading={loading}
        isError={isError}
        error={error}
        isRefetching={isRefetching}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={hasNextPage}
        totalCount={totalCount}
        onLoadMore={loadMore}
        onRefresh={() => void refetchUsers()}
        onRetryNextPage={retryNextPage}
        listHeader={listHeader}
        emptyTitle="No Matching Users Found"
        emptyDescription="Try adjusting your search or clearing your status, role, or branch filters."
        emptyActionLabel="Reset Filters"
        onEmptyAction={handleResetFilters}
        contentContainerStyle={styles.listContent}
      />

      <InviteUserModal
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onSubmit={inviteUser}
        availableRoles={availableRoles}
        availableBranches={availableBranches}
        targetOrganisationName={effectiveOrgName}
        loading={isInviting}
      />

      <EditUserModal
        visible={Boolean(editingUser)}
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSubmit={(userId, payload) => updateUser({ userId, payload })}
        loading={isUpdatingUser}
      />

      <AddRoleModal
        visible={Boolean(roleTargetUser)}
        onClose={() => setRoleTargetUser(null)}
        onAssign={(payload) =>
          assignRole({ userId: roleTargetUser!.id, payload })
        }
        userDisplayName={roleTargetUser?.displayName ?? ''}
        assignedRoleIds={(roleTargetUser?.activeRoles ?? []).map(
          (r) => r.roleId || r.id,
        )}
        availableRoles={availableRoles}
        loading={isAssigningRole}
      />

      <ChangeStatusModal
        visible={Boolean(statusTargetUser)}
        targetUser={statusTargetUser}
        currentUserId={currentUser?.id}
        onClose={() => setStatusTargetUser(null)}
        onSubmit={(userId, payload) => changeUserStatus({ userId, payload })}
        loading={isChangingStatus}
      />

      <BulkRoleAssignModal
        visible={bulkAssignOpen}
        onClose={() => setBulkAssignOpen(false)}
        users={users}
        availableRoles={availableRoles}
        loading={isBulkAssigning}
        onSubmit={bulkAssignRoles}
      />

      <DeleteUserModal
        visible={Boolean(deleteTargetUser)}
        user={deleteTargetUser}
        blockerInfo={deleteBlockers}
        loading={isDeletingUser}
        onClose={() => {
          setDeleteTargetUser(null);
          setDeleteBlockers(null);
        }}
        onConfirmDelete={handleConfirmDelete}
        onSwitchToDeactivate={(target) => {
          setDeleteTargetUser(null);
          setDeleteBlockers(null);
          setStatusTargetUser(target);
        }}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 12,
  },
  orgBadgeRow: {
    flexDirection: 'row',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    minWidth: '47%',
    flexGrow: 1,
    gap: 4,
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterCard: {
    gap: 10,
  },
  twoColFilters: {
    flexDirection: 'row',
    gap: 8,
  },
  filterCol: {
    flex: 1,
  },
});
