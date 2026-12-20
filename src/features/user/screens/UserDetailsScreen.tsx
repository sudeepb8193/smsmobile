import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  Clock,
  Edit3,
  Key,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { isSmsApiError } from '@/lib/api/errors';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard, SMSTabs } from '@/components/ui';
import { SMSErrorState, SMSLoading } from '@/components/feedback';
import { UserRoleChips } from '../components/UserRoleChips';
import { EffectivePermissionsDrawer } from '../components/EffectivePermissionsDrawer';
import { RoleAssignmentHistoryLog } from '../components/RoleAssignmentHistoryLog';
import { EditUserModal } from '../components/EditUserModal';
import { AddRoleModal } from '../components/AddRoleModal';
import { RemoveRoleImpactModal } from '../components/RemoveRoleImpactModal';
import { ChangeStatusModal } from '../components/ChangeStatusModal';
import { DeleteUserModal } from '../components/DeleteUserModal';
import { extractDeleteBlockers, useUserDetails } from '../hooks/useUser';
import type { UserRoleRef } from '../types';

export interface UserDetailsScreenProps {
  userId: string;
}

export function UserDetailsScreen({ userId }: UserDetailsScreenProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();

  const {
    currentUser,
    user,
    userDetails,
    availableRoles,
    isLoading,
    detailsLoading,
    error,
    canEditUser,
    canDeleteUser,
    canCreateUser,
    canManageRoles,
    updateUser,
    isUpdatingUser,
    assignRole,
    isAssigningRole,
    setPrimaryRole,
    removeRole,
    isRemovingRole,
    changeStatus,
    isChangingStatus,
    resendInvite,
    isResendingInvite,
    deleteUser,
    isDeletingUser,
  } = useUserDetails(userId);

  const [activeTab, setActiveTab] = useState<'effective' | 'history'>('effective');
  const [editOpen, setEditOpen] = useState(false);
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [roleToRemove, setRoleToRemove] = useState<UserRoleRef | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBlockers, setDeleteBlockers] = useState<Record<string, unknown> | null>(
    null,
  );

  const handleConfirmDelete = async () => {
    setDeleteBlockers(null);
    try {
      await deleteUser();
      setDeleteOpen(false);
      router.replace('/(staff)/users' as never);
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

  const assignedRoles = userDetails?.activeRoles ?? user?.activeRoles ?? [];

  return (
    <SMSScreen
      scrollable
      keyboardAware
      header={
        <AppHeader
          testID="user-details-header"
          title={user?.displayName ?? 'User Details'}
          subtitle={user?.email || user?.phoneNumber || 'Account & Roles'}
          onBackPress={() => router.back()}
        />
      }
    >
      {isLoading ? (
        <SMSLoading label="Loading user account details..." />
      ) : error || !user ? (
        <SMSErrorState
          title="User Not Found"
          message={
            error ||
            'The requested user account does not exist or is outside your scope.'
          }
          retryLabel="Back to Users"
          onRetry={() => router.back()}
        />
      ) : (
        <>
          {/* Profile Hero Card */}
          <SMSCard style={styles.card}>
            <View style={styles.heroTop}>
              <SMSAvatar
                name={user.displayName}
                uri={user.profilePhotoUrl}
                size="lg"
                goldRing
              />
              <View style={styles.heroInfo}>
                <Text
                  testID="user-details-name"
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.lg,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {user.displayName}
                </Text>
                <View style={styles.heroBadges}>
                  <SMSBadge
                    label={user.status.replace('_', ' ')}
                    variant={
                      user.status === 'active'
                        ? 'success'
                        : user.status === 'pending_invite'
                          ? 'gold'
                          : 'neutral'
                    }
                    size="sm"
                  />
                </View>
                <View style={styles.contactLine}>
                  <Mail size={12} color={theme.colors.textMuted} />
                  <Text
                    style={{
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.xs,
                    }}
                  >
                    {user.email || 'No email registered'}
                  </Text>
                </View>
                {user.phoneNumber ? (
                  <View style={styles.contactLine}>
                    <Phone size={12} color={theme.colors.textMuted} />
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.xs,
                      }}
                    >
                      {user.phoneCountryCode ? `${user.phoneCountryCode} ` : ''}
                      {user.phoneNumber}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* 4-Tile Metadata Grid */}
            <View style={styles.metaGrid}>
              <View
                style={[
                  styles.metaTile,
                  {
                    backgroundColor: theme.colors.input,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <View style={styles.tileLabelRow}>
                  <Clock size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Last Login
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleDateString()
                    : 'Never logged in'}
                </Text>
              </View>

              <View
                style={[
                  styles.metaTile,
                  {
                    backgroundColor: theme.colors.input,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <View style={styles.tileLabelRow}>
                  <Building2 size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Home Branch
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {user.homeBranch?.name || 'All Branches'}
                </Text>
              </View>

              <View
                style={[
                  styles.metaTile,
                  {
                    backgroundColor: theme.colors.input,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <View style={styles.tileLabelRow}>
                  <Shield size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Active Roles
                  </Text>
                </View>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {assignedRoles.length} Assigned
                </Text>
              </View>

              <View
                style={[
                  styles.metaTile,
                  {
                    backgroundColor: theme.colors.input,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <View style={styles.tileLabelRow}>
                  <Key size={12} color={theme.colors.primary} />
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Access Status
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.success,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {user.status === 'active'
                    ? 'Active & Ready'
                    : user.status.replace('_', ' ')}
                </Text>
              </View>
            </View>

            {/* Quick Actions Bar */}
            <View style={styles.actionRow}>
              {canEditUser ? (
                <SMSButton
                  testID="details-edit-profile-btn"
                  title="Edit Profile"
                  variant="outline"
                  size="sm"
                  leftIcon={<Edit3 size={14} color={theme.colors.primary} />}
                  onPress={() => setEditOpen(true)}
                />
              ) : null}

              {canManageRoles ? (
                <SMSButton
                  testID="details-assign-role-btn"
                  title="Assign Role"
                  variant="primary"
                  size="sm"
                  leftIcon={<ShieldCheck size={14} color={theme.colors.onPrimary} />}
                  onPress={() => setAddRoleOpen(true)}
                />
              ) : null}

              {canCreateUser && user.status === 'pending_invite' ? (
                <SMSButton
                  testID="details-resend-invite-btn"
                  title="Resend Invite"
                  variant="secondary"
                  size="sm"
                  loading={isResendingInvite}
                  leftIcon={<RotateCcw size={14} color={theme.colors.primary} />}
                  onPress={() => void resendInvite().catch(() => undefined)}
                />
              ) : null}

              {canEditUser && user.status === 'active' ? (
                <SMSButton
                  testID="details-status-btn"
                  title="Deactivate / Suspend"
                  variant="outline"
                  size="sm"
                  leftIcon={<UserX size={14} color={theme.colors.danger} />}
                  onPress={() => setStatusOpen(true)}
                />
              ) : canEditUser &&
                (user.status === 'deactivated' || user.status === 'suspended') ? (
                <SMSButton
                  testID="details-reactivate-btn"
                  title="Reactivate"
                  variant="secondary"
                  size="sm"
                  leftIcon={<UserCheck size={14} color={theme.colors.success} />}
                  onPress={() => setStatusOpen(true)}
                />
              ) : null}

              {canDeleteUser ? (
                <SMSButton
                  testID="details-delete-user-btn"
                  title="Delete"
                  variant="danger"
                  size="sm"
                  leftIcon={<Trash2 size={14} color={theme.colors.onPrimary} />}
                  onPress={() => {
                    setDeleteBlockers(null);
                    setDeleteOpen(true);
                  }}
                />
              ) : null}
            </View>
          </SMSCard>

          {/* Assigned Roles Section */}
          <SMSCard style={styles.card}>
            <View style={styles.sectionHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Assigned Roles
              </Text>
              {canManageRoles ? (
                <SMSButton
                  title="Add Role"
                  variant="ghost"
                  size="sm"
                  leftIcon={<Plus size={14} color={theme.colors.primary} />}
                  onPress={() => setAddRoleOpen(true)}
                />
              ) : null}
            </View>

            {detailsLoading ? (
              <SMSLoading label="Loading role assignments..." />
            ) : (
              <UserRoleChips
                roles={assignedRoles}
                readOnly={!canManageRoles}
                onMakePrimary={(role) =>
                  void setPrimaryRole(role).catch(() => undefined)
                }
                onRemoveRole={setRoleToRemove}
                onAddRoleClick={canManageRoles ? () => setAddRoleOpen(true) : undefined}
              />
            )}
          </SMSCard>

          {/* Tabs: Effective Permissions Union vs Audit History */}
          <View style={styles.tabsWrap}>
            <SMSTabs
              testID="user-details-tabs"
              activeKey={activeTab}
              onChange={setActiveTab}
              items={[
                {
                  key: 'effective',
                  label: 'Effective Permissions',
                  badgeCount: userDetails?.effectivePermissions?.length ?? 0,
                },
                {
                  key: 'history',
                  label: 'Assignment Audit Log',
                  badgeCount:
                    (userDetails?.activeRoles?.length ?? 0) +
                    (userDetails?.historicalRoles?.length ?? 0),
                },
              ]}
            />
          </View>

          {activeTab === 'effective' ? (
            <EffectivePermissionsDrawer
              effectivePermissions={userDetails?.effectivePermissions ?? []}
              userDisplayName={user.displayName}
            />
          ) : (
            <RoleAssignmentHistoryLog
              activeRoles={userDetails?.activeRoles ?? []}
              historicalRoles={userDetails?.historicalRoles ?? []}
            />
          )}

          {/* Modals */}
          <EditUserModal
            visible={editOpen}
            user={user}
            onClose={() => setEditOpen(false)}
            onSubmit={(_, payload) => updateUser(payload)}
            loading={isUpdatingUser}
          />

          <AddRoleModal
            visible={addRoleOpen}
            onClose={() => setAddRoleOpen(false)}
            onAssign={assignRole}
            userDisplayName={user.displayName}
            assignedRoleIds={assignedRoles.map((r) => r.roleId || r.id)}
            availableRoles={availableRoles}
            loading={isAssigningRole}
          />

          <RemoveRoleImpactModal
            visible={Boolean(roleToRemove)}
            onClose={() => setRoleToRemove(null)}
            onConfirmRemove={removeRole}
            userId={user.id}
            userDisplayName={user.displayName}
            roleToRemove={roleToRemove}
            loading={isRemovingRole}
          />

          <ChangeStatusModal
            visible={statusOpen}
            targetUser={user}
            currentUserId={currentUser?.id}
            onClose={() => setStatusOpen(false)}
            onSubmit={(_, payload) => changeStatus(payload)}
            loading={isChangingStatus}
          />

          <DeleteUserModal
            visible={deleteOpen}
            user={user}
            blockerInfo={deleteBlockers}
            loading={isDeletingUser}
            onClose={() => {
              setDeleteOpen(false);
              setDeleteBlockers(null);
            }}
            onConfirmDelete={handleConfirmDelete}
            onSwitchToDeactivate={() => {
              setDeleteOpen(false);
              setDeleteBlockers(null);
              setStatusOpen(true);
            }}
          />
        </>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroInfo: {
    flex: 1,
    gap: 4,
  },
  heroBadges: {
    flexDirection: 'row',
  },
  contactLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaTile: {
    minWidth: '47%',
    flexGrow: 1,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  tileLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabsWrap: {
    marginBottom: 10,
  },
});
