import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Building2,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  Mail,
  MoreVertical,
  Phone,
  RotateCcw,
  Shield,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSAvatar, SMSBadge, SMSBottomSheet, SMSCard } from '@/components/ui';
import type { UserSummary } from '../types';

export interface UserCardProps {
  user: UserSummary;
  canEditUser: boolean;
  canDeleteUser: boolean;
  canManageRoles: boolean;
  resendingId?: string | null;
  onPress: (user: UserSummary) => void;
  onOpenEdit: (user: UserSummary) => void;
  onOpenAddRole: (user: UserSummary) => void;
  onResendInvite: (userId: string) => void;
  onOpenStatus: (user: UserSummary) => void;
  onOpenDelete: (user: UserSummary) => void;
}

export function UserCard({
  user,
  canEditUser,
  canDeleteUser,
  canManageRoles,
  resendingId,
  onPress,
  onOpenEdit,
  onOpenAddRole,
  onResendInvite,
  onOpenStatus,
  onOpenDelete,
}: UserCardProps) {
  const theme = useSmsTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const primaryRole =
    user.primaryRole ||
    user.activeRoles?.find((r) => r.isPrimary)?.role ||
    user.activeRoles?.[0]?.role ||
    user.activeRoles?.[0] ||
    null;

  const activeRoles = user.activeRoles ?? [];
  const otherRolesCount = activeRoles.length > 1 ? activeRoles.length - 1 : 0;
  const isExpired = Boolean(user.isInviteExpired);

  const statusBadge: {
    label: string;
    variant: 'success' | 'gold' | 'danger' | 'neutral';
  } =
    user.status === 'active'
      ? { label: 'Active', variant: 'success' }
      : user.status === 'pending_invite'
        ? isExpired
          ? { label: 'Expired Invite', variant: 'danger' }
          : { label: 'Pending Invite', variant: 'gold' }
        : user.status === 'suspended'
          ? { label: 'Suspended', variant: 'danger' }
          : { label: 'Deactivated', variant: 'neutral' };

  const lastLoginText = user.lastLoginAt
    ? new Date(user.lastLoginAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : user.createdAt
      ? `Joined ${new Date(user.createdAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })}`
      : 'Never active';

  return (
    <>
      <SMSCard
        testID={`user-card-${user.id}`}
        onPress={() => onPress(user)}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <SMSBadge
            label={statusBadge.label}
            variant={statusBadge.variant}
            size="sm"
            showDot
          />
          <Pressable
            testID={`user-card-menu-${user.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${user.displayName}`}
            onPress={(e) => {
              e.stopPropagation?.();
              setMenuOpen(true);
            }}
            style={[styles.menuBtn, { borderColor: theme.colors.borderSubtle }]}
          >
            <MoreVertical size={16} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.profileRow}>
          <SMSAvatar
            name={user.displayName}
            uri={user.profilePhotoUrl}
            size="md"
            goldRing={Boolean(primaryRole)}
          />
          <View style={styles.profileText}>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {user.displayName || 'Unnamed User'}
            </Text>
            {user.username && user.username !== user.email ? (
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontFamily: 'monospace',
                }}
              >
                @{user.username}
              </Text>
            ) : null}
          </View>
          <ChevronRight size={16} color={theme.colors.textMuted} />
        </View>

        <View style={styles.contactStack}>
          <View style={styles.metaRow}>
            <Mail size={13} color={theme.colors.textMuted} />
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSizes.xs,
                flex: 1,
              }}
            >
              {user.email || 'No email registered'}
            </Text>
          </View>
          {user.phoneNumber ? (
            <View style={styles.metaRow}>
              <Phone size={13} color={theme.colors.textMuted} />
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

        <View
          style={[
            styles.footerMeta,
            { borderTopColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.rolesWrap}>
            {primaryRole ? (
              <View
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primaryBorder,
                  },
                ]}
              >
                <Star size={11} color={theme.colors.primary} />
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.primary,
                    fontSize: 11,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {primaryRole.name}
                </Text>
              </View>
            ) : (
              <SMSBadge label="No Role Assigned" variant="neutral" size="sm" />
            )}
            {otherRolesCount > 0 ? (
              <SMSBadge label={`+${otherRolesCount} more`} variant="gold" size="sm" />
            ) : null}
          </View>

          <View style={styles.bottomLine}>
            <View style={styles.metaRow}>
              <Building2 size={12} color={theme.colors.primary} />
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: 11,
                }}
              >
                {user.homeBranch?.name || 'All Branches Scope'}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Clock size={11} color={theme.colors.textMuted} />
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                }}
              >
                {lastLoginText}
              </Text>
            </View>
          </View>
        </View>
      </SMSCard>

      <SMSBottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={user.displayName}
        subtitle={user.email || user.phoneNumber || 'User account actions'}
      >
        <View style={styles.sheetList}>
          <Pressable
            onPress={() => {
              setMenuOpen(false);
              onPress(user);
            }}
            style={styles.sheetRow}
          >
            <Eye size={17} color={theme.colors.primary} />
            <Text style={[styles.sheetText, { color: theme.colors.textPrimary }]}>
              View Details & Permissions
            </Text>
          </Pressable>

          {canEditUser ? (
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onOpenEdit(user);
              }}
              style={styles.sheetRow}
            >
              <Edit3 size={17} color={theme.colors.primary} />
              <Text style={[styles.sheetText, { color: theme.colors.textPrimary }]}>
                Edit User Info
              </Text>
            </Pressable>
          ) : null}

          {canManageRoles ? (
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onOpenAddRole(user);
              }}
              style={styles.sheetRow}
            >
              <Shield size={17} color={theme.colors.primary} />
              <Text style={[styles.sheetText, { color: theme.colors.textPrimary }]}>
                Assign Roles
              </Text>
            </Pressable>
          ) : null}

          {user.status === 'pending_invite' ? (
            <Pressable
              disabled={resendingId === user.id}
              onPress={() => {
                setMenuOpen(false);
                onResendInvite(user.id);
              }}
              style={styles.sheetRow}
            >
              <RotateCcw size={17} color={theme.colors.gold} />
              <Text style={[styles.sheetText, { color: theme.colors.textPrimary }]}>
                {resendingId === user.id ? 'Resending...' : 'Resend Invitation'}
              </Text>
            </Pressable>
          ) : canEditUser ? (
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onOpenStatus(user);
              }}
              style={styles.sheetRow}
            >
              <UserCheck size={17} color={theme.colors.primary} />
              <Text style={[styles.sheetText, { color: theme.colors.textPrimary }]}>
                Change Status
              </Text>
            </Pressable>
          ) : null}

          {canDeleteUser ? (
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                onOpenDelete(user);
              }}
              style={styles.sheetRow}
            >
              <Trash2 size={17} color={theme.colors.danger} />
              <Text style={[styles.sheetText, { color: theme.colors.danger }]}>
                Delete User
              </Text>
            </Pressable>
          ) : null}
        </View>
      </SMSBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  contactStack: {
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerMeta: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 8,
  },
  rolesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sheetList: {
    gap: 4,
    paddingBottom: 12,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sheetText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
