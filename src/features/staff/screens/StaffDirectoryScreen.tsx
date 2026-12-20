import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, UserPlus, Users } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSConfirmationDialog,
} from '@/components/ui';
import { StaffCard } from '../components/StaffCard';
import { StatusChangeModal } from '../components/modals/StatusChangeModal';
import { LinkUserModal } from '../components/modals/LinkUserModal';
import { useMyStaffSelfProfileQuery } from '../api/staff.queries';
import { useStaffDirectory } from '../hooks/useStaff';
import type { StaffRecord } from '../types';

const STATUS_TABS = [
  { label: 'All Staff', value: '' },
  { label: 'Active', value: 'active' },
  { label: 'On Leave', value: 'on_leave' },
  { label: 'Suspended', value: 'suspended' },
  { label: 'Terminated', value: 'terminated' },
] as const;

export function StaffDirectoryScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { organisations, setSelectedOrganization } = useBranch();

  const {
    isSuperAdmin,
    isServiceStaffOnly,
    effectiveOrgId,
    effectiveOrgName,
    currentBranch,
    staffList,
    totalCount,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    loading,
    isRefetching,
    isFetchingNextPage,
    isFetchNextPageError,
    hasNextPage,
    isError,
    error,
    loadMore,
    retryNextPage,
    refetch,
    updateStatus,
    linkUser,
    removeStaff,
    isActionPending,
  } = useStaffDirectory();

  const myProfileQuery = useMyStaffSelfProfileQuery(
    effectiveOrgId,
    isServiceStaffOnly,
  );

  const [statusTarget, setStatusTarget] = useState<StaffRecord | null>(null);
  const [linkTarget, setLinkTarget] = useState<StaffRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffRecord | null>(null);

  const canCreateStaff = can('staff.create');

  const renderItem = useCallback(
    ({ item }: { item: StaffRecord }) => (
      <StaffCard
        staff={item}
        onPressProfile={(s) => router.push(`/(staff)/employees/${s.id}` as never)}
        onPressDesignations={(s) =>
          router.push(`/(staff)/designations/${s.id}` as never)
        }
        onOpenStatusModal={setStatusTarget}
        onOpenLinkModal={setLinkTarget}
        onOpenDeleteModal={setDeleteTarget}
      />
    ),
    [router],
  );

  if (isServiceStaffOnly) {
    return (
      <SMSScreen
        scrollable
        header={
          <AppHeader
            testID="staff-directory-header"
            title="My Employee Profile"
            subtitle="HR records, contacts & branch assignments"
            onBackPress={() => router.back()}
          />
        }
      >
        {myProfileQuery.isLoading ? (
          <SMSLoading label="Loading your profile..." />
        ) : myProfileQuery.isError || !myProfileQuery.data ? (
          <SMSErrorState
            title="Profile Unavailable"
            message="Could not retrieve your employee profile."
            onRetry={() => void myProfileQuery.refetch()}
          />
        ) : (
          <View style={styles.selfActions}>
            <SMSButton
              testID="open-my-hr-profile-btn"
              title="Open My HR Profile"
              variant="primary"
              onPress={() => router.push('/(staff)/employees/me' as never)}
              fullWidth
            />
            <SMSButton
              testID="open-my-services-shortcut-btn"
              title="My Services & Specialties"
              variant="secondary"
              onPress={() =>
                router.push('/(staff)/designations/my-services' as never)
              }
              fullWidth
            />
          </View>
        )}
      </SMSScreen>
    );
  }

  return (
    <SMSScreen
      scrollable={false}
      header={
        <AppHeader
          testID="staff-directory-header"
          title="Staff Management"
          subtitle={`${effectiveOrgName}${currentBranch ? ` • ${currentBranch.name}` : ''}`}
          onBackPress={() => router.back()}
          rightAction={
            canCreateStaff ? (
              <SMSButton
                testID="add-employee-btn"
                title="Add"
                accessibilityLabel="Add Employee"
                variant="secondary"
                size="sm"
                leftIcon={<UserPlus size={15} color={theme.colors.primary} />}
                onPress={() => router.push('/(staff)/employees/create' as never)}
              />
            ) : undefined
          }
        />
      }
    >
      <SMSInfiniteList
        testID="staff-directory-list"
        data={staffList}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        isLoading={loading}
        isRefetching={isRefetching}
        onRefresh={refetch}
        onLoadMore={loadMore}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onRetryNextPage={retryNextPage}
        isError={isError}
        error={error}
        totalCount={totalCount}
        listHeader={
          <View style={styles.headerContent}>
            <View style={styles.topActionBar}>
              <View style={styles.branchRow}>
                {currentBranch ? (
                  <SMSBadge
                    label={currentBranch.name}
                    variant="primary"
                    size="sm"
                  />
                ) : null}
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  {totalCount} employee{totalCount === 1 ? '' : 's'}
                </Text>
              </View>
            </View>

            {isSuperAdmin && organisations.length > 0 ? (
              <SMSDropdown
                testID="staff-dir-org-select"
                label="Organisation Scope"
                options={organisations.map((org) => ({
                  value: org.id,
                  label: org.name,
                }))}
                value={effectiveOrgId ?? ''}
                onChange={(orgId) => {
                  const found = organisations.find((o) => o.id === orgId) ?? null;
                  void setSelectedOrganization(found);
                }}
              />
            ) : null}

            <SMSSearchInput
              testID="staff-dir-search-input"
              placeholder="Search staff by name, code, phone, or email..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.statusPillsRow}
            >
              {STATUS_TABS.map((tab) => {
                const selected = statusFilter === tab.value;
                return (
                  <Pressable
                    key={tab.value || 'all'}
                    testID={`staff-dir-status-${tab.value || 'all'}`}
                    onPress={() => setStatusFilter(tab.value)}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: selected
                          ? theme.colors.primary
                          : theme.colors.card,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                        borderRadius: theme.radius.pill,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected
                          ? theme.colors.onPrimary
                          : theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        emptyComponent={
          <SMSEmptyState
            icon={<Users size={28} color={theme.colors.primary} />}
            title="No employees found"
            description={
              searchQuery || statusFilter
                ? 'Try adjusting your search criteria or status filter.'
                : currentBranch
                  ? `No staff members found assigned to ${currentBranch.name}. Add your first employee.`
                  : 'Get started by creating your first salon employee.'
            }
            actionLabel={canCreateStaff ? 'Add Employee' : undefined}
            onAction={
              canCreateStaff
                ? () => router.push('/(staff)/employees/create' as never)
                : undefined
            }
          />
        }
      />

      <StatusChangeModal
        visible={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        staff={statusTarget}
        loading={isActionPending}
        onConfirm={async (newStatus, reason) => {
          if (!statusTarget) return;
          await updateStatus(statusTarget.id, newStatus, reason);
          setStatusTarget(null);
        }}
      />

      <LinkUserModal
        visible={Boolean(linkTarget)}
        onClose={() => setLinkTarget(null)}
        staff={linkTarget}
        existingStaffList={staffList}
        loading={isActionPending}
        onLink={async (userId) => {
          if (!linkTarget) return;
          await linkUser(linkTarget.id, userId);
          setLinkTarget(null);
        }}
      />

      <SMSConfirmationDialog
        visible={Boolean(deleteTarget)}
        title={`Terminate Employee – ${deleteTarget?.fullName ?? ''}`}
        message={`Are you sure you want to terminate ${deleteTarget?.fullName ?? ''} (${deleteTarget?.employeeCode ?? ''})? If historical transactions exist, the profile will be archived and marked as Terminated.`}
        confirmLabel="Confirm Termination"
        destructive
        loading={isActionPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeStaff(deleteTarget.id, deleteTarget.fullName);
          setDeleteTarget(null);
        }}
      />

      <View style={styles.hiddenRef}>
        <Building2 size={1} color="transparent" />
      </View>
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  headerContent: { gap: 10, paddingBottom: 12 },
  topActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  statusPillsRow: { gap: 8, paddingVertical: 2 },
  statusChip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  selfActions: { gap: 12 },
  hiddenRef: { width: 0, height: 0, overflow: 'hidden' },
});
