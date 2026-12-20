import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Briefcase,
  Building2,
  ChevronRight,
  Scissors,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission } from '@/hooks';
import { AppHeader, SMSInfiniteList, SMSScreen } from '@/components/layout';
import { SMSDropdown, SMSSearchInput } from '@/components/forms';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import { useStaffDesignationDirectory } from '../hooks/useStaffDesignation';
import type { StaffMasterProfile } from '../types';

export function StaffDesignationDirectoryScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { organisations, setSelectedOrganization } = useBranch();
  const canCreateStaff = can('staff.create');

  const {
    isSuperAdmin,
    isServiceStaffOnly,
    effectiveOrgId,
    effectiveOrgName,
    staffList,
    totalCount,
    myProfile,
    myProfileLoading,
    myProfileError,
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
    refetchMyProfile,
  } = useStaffDesignationDirectory();

  const renderStaffItem = useCallback(
    ({ item }: { item: StaffMasterProfile }) => (
      <Pressable
        testID={`staff-designation-item-${item.id}`}
        onPress={() => router.push(`/(staff)/designations/${item.id}` as never)}
      >
        <SMSCard style={styles.staffCard}>
          <View style={styles.staffRow}>
            <SMSAvatar
              name={item.fullName}
              uri={item.profilePhotoUrl}
              size="md"
              goldRing={item.employmentStatus === 'active'}
            />
            <View style={styles.staffMeta}>
              <View style={styles.nameRow}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.sm,
                    fontWeight: theme.typography.fontWeights.bold,
                    flexShrink: 1,
                  }}
                >
                  {item.fullName}
                </Text>
                <SMSBadge
                  label={item.employmentStatus}
                  variant={item.employmentStatus === 'active' ? 'success' : 'neutral'}
                  size="sm"
                />
              </View>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                {item.employeeCode} •{' '}
                {item.currentEmployment?.designation || 'Staff Member'}
              </Text>
              {item.homeBranch?.name ? (
                <View style={styles.branchRow}>
                  <Building2 size={11} color={theme.colors.textMuted} />
                  <Text
                    numberOfLines={1}
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: 11,
                    }}
                  >
                    {item.homeBranch.name}
                  </Text>
                </View>
              ) : null}
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </View>
        </SMSCard>
      </Pressable>
    ),
    [router, theme],
  );

  if (isServiceStaffOnly) {
    return (
      <SMSScreen
        scrollable
        header={
          <AppHeader
            testID="staff-designations-header"
            title="My Designations & Services"
            subtitle="Skills, specialties & assigned catalog"
            onBackPress={() => router.back()}
          />
        }
      >
        {myProfileLoading ? (
          <SMSLoading label="Loading your staff profile..." />
        ) : myProfileError || !myProfile ? (
          <SMSErrorState
            title="Profile Unavailable"
            message={myProfileError ?? 'Unable to resolve your staff record.'}
            onRetry={refetchMyProfile}
          />
        ) : (
          <View style={styles.selfContainer}>
            <SMSCard style={styles.selfCard}>
              <View style={styles.staffRow}>
                <SMSAvatar
                  name={myProfile.fullName}
                  uri={myProfile.profilePhotoUrl}
                  size="lg"
                  goldRing
                />
                <View style={styles.staffMeta}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.md,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {myProfile.fullName}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                    }}
                  >
                    {myProfile.employeeCode} •{' '}
                    {myProfile.homeBranch?.name ?? 'Assigned Branch'}
                  </Text>
                </View>
              </View>
            </SMSCard>

            <SMSButton
              testID="open-own-designation-workspace-btn"
              title="Open My Designations & Skills"
              variant="primary"
              leftIcon={<Briefcase size={16} color={theme.colors.onPrimary} />}
              onPress={() =>
                router.push(`/(staff)/designations/${myProfile.id}` as never)
              }
              fullWidth
            />
            <SMSButton
              testID="open-my-services-btn"
              title="View My Services & Specialties"
              variant="secondary"
              leftIcon={<Scissors size={16} color={theme.colors.primary} />}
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
          testID="staff-designations-header"
          title="Staff Designations & Services"
          subtitle={`${effectiveOrgName} • ${totalCount} Employee${totalCount === 1 ? '' : 's'}`}
          onBackPress={() => router.back()}
        />
      }
    >
      <SMSInfiniteList
        testID="staff-designation-list"
        data={staffList}
        keyExtractor={(item) => item.id}
        renderItem={renderStaffItem}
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
          <View style={styles.filtersHeader}>
            {canCreateStaff ? (
              <SMSButton
                testID="staff-des-add-employee-btn"
                title="Add Employee"
                variant="primary"
                size="sm"
                leftIcon={<UserPlus size={14} color={theme.colors.onPrimary} />}
                onPress={() => router.push('/(staff)/employees/create' as never)}
              />
            ) : null}

            {isSuperAdmin && organisations.length > 0 ? (
              <SMSDropdown
                testID="staff-des-org-select"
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
              testID="staff-des-search-input"
              placeholder="Search employee name or code..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <View style={styles.statusRow}>
              {(['active', 'all'] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <Pressable
                    key={status}
                    testID={`staff-des-status-${status}`}
                    onPress={() => setStatusFilter(status)}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.card,
                        borderColor: active
                          ? theme.colors.primary
                          : theme.colors.borderSubtle,
                        borderRadius: theme.radius.pill,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active
                          ? theme.colors.onPrimary
                          : theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.xs,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {status === 'active' ? 'Active Staff' : 'All Statuses'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        emptyComponent={
          <SMSEmptyState
            icon={<Users size={28} color={theme.colors.primary} />}
            title="No Staff Profiles Found"
            description="No employee records match your current search or organization filter."
          />
        }
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  filtersHeader: { gap: 10, paddingBottom: 12 },
  statusRow: { flexDirection: 'row', gap: 8 },
  statusChip: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  staffCard: { marginBottom: 10 },
  staffRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  staffMeta: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  branchRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  selfContainer: { gap: 12 },
  selfCard: { marginBottom: 4 },
});
