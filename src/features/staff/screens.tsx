import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeftRight,
  Building2,
  CalendarCheck2,
  CalendarDays,
  Clock,
  ListChecks,
  LogOut,
  Palette,
  Plus,
  Settings,
  Settings2,
  Shield,
  Store,
  Users,
} from 'lucide-react-native';
import { useAuth, useBranch, usePermission, useTheme } from '@/hooks';
import { useSmsTheme } from '@/theme';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SMSHeader, SMSScreen } from '@/components/layout';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard, SMSMenuItem } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';
import { BranchSwitcherModal } from '@/features/branches';
import {
  useMarketplaceSettingQuery,
  useSuperAdminOrganisationsQuery,
} from '@/features/super-admin-organisations';

export function StaffHomeScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { user, role } = useAuth();
  const { can, canAccessRoute } = usePermission();
  const { selectedOrganization, selectedBranch } = useBranch();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const isSuperAdmin = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateOrg = can('organizations.create');
  const canManageUsers = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
    ],
    requiredPermission: 'users.view',
  });
  const canManageBranches =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'branches.view',
    });

  const saOrgsQuery = useSuperAdminOrganisationsQuery(
    { search: '', status: 'all', plan: 'all', operatingMode: 'all', page: 1, limit: 5 },
    isSuperAdmin,
  );
  const marketplaceQuery = useMarketplaceSettingQuery(isSuperAdmin);

  if (isSuperAdmin) {
    const totalOrgs = saOrgsQuery.data?.meta?.total;
    const marketplaceEnabled = Boolean(marketplaceQuery.data?.marketplaceEnabled);

    return (
      <FeaturePlaceholderScreen
        title="SaaS Platform Dashboard"
        subtitle={user?.displayName ?? 'Super Admin'}
        moduleTag="Super Admin • SaaS Owner"
        description="Manage all registered salon organisations, operating modes, marketplace availability, owner accounts, and subscriptions."
      >
        <View style={styles.badges}>
          <SMSBadge label="Role: Super Admin" variant="gold" />
          <SMSBadge
            label={totalOrgs !== undefined ? `Organisations: ${totalOrgs}` : 'Organisations'}
            variant="primary"
          />
          <SMSBadge
            label={marketplaceEnabled ? 'Marketplace: Active' : 'Marketplace: Disabled'}
            variant={marketplaceEnabled ? 'success' : 'neutral'}
          />
        </View>
        <View style={styles.actions}>
          <SMSButton
            testID="sa-open-organisations-button"
            title="Organisations & Setup"
            variant="primary"
            leftIcon={<Building2 size={16} color={theme.colors.onPrimary} />}
            onPress={() => router.push('/(staff)/organisations' as never)}
            fullWidth
          />
          {canCreateOrg ? (
            <SMSButton
              testID="sa-create-organisation-button"
              title="Create New Organisation"
              variant="secondary"
              leftIcon={<Plus size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/organisations/create' as never)}
              fullWidth
            />
          ) : null}
          <SMSButton
            testID="sa-open-roles-button"
            title="Roles & Access Control"
            variant="secondary"
            leftIcon={<Shield size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/roles' as never)}
            fullWidth
          />
          {canManageUsers ? (
            <SMSButton
              testID="sa-open-users-button"
              title="User Management"
              variant="secondary"
              leftIcon={<Users size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/users' as never)}
              fullWidth
            />
          ) : null}
          <SMSButton
            title="Platform Context & Sign Out"
            variant="outline"
            onPress={() => router.push('/(staff)/settings')}
            fullWidth
          />
        </View>
      </FeaturePlaceholderScreen>
    );
  }

  return (
    <FeaturePlaceholderScreen
      title={isOwner ? 'Salon Owner Dashboard' : 'Staff Dashboard'}
      subtitle={user?.displayName ?? 'Team Member'}
      moduleTag={isOwner ? 'Module 01 • Owner' : 'Modules 05–07 • Staff'}
      description={`Role-aware landing workspace for ${user?.displayName ?? 'Team Member'}. Business KPIs and role widgets will be implemented in upcoming modules.`}
    >
      <View style={styles.badges}>
        <SMSBadge label={`Role: ${role ?? 'Staff'}`} variant="primary" />
        <SMSBadge
          label={`Org: ${selectedOrganization?.name ?? user?.organizationName ?? 'None'}`}
          variant="neutral"
        />
        <SMSBadge label={`Branch: ${selectedBranch?.name ?? 'All Branches'}`} variant="gold" />
      </View>
      <View style={styles.actions}>
        {isOwner ? (
          <>
            <SMSButton
              testID="owner-my-organisation-button"
              title="My Organization Setup"
              variant="primary"
              leftIcon={<Building2 size={16} color={theme.colors.onPrimary} />}
              onPress={() => router.push('/(onboarding)/business?mode=edit')}
              fullWidth
            />
            <SMSButton
              testID="owner-branch-switcher-button"
              title={`Switch Branch (${selectedBranch?.name ?? 'Select'})`}
              variant="outline"
              leftIcon={<ArrowLeftRight size={16} color={theme.colors.primary} />}
              onPress={() => setSwitcherOpen(true)}
              fullWidth
            />
          </>
        ) : null}
        {canManageBranches ? (
          <SMSButton
            testID="staff-home-branches-button"
            title="Branch Management"
            variant="secondary"
            leftIcon={<Store size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/branches' as never)}
            fullWidth
          />
        ) : null}
        {canManageUsers ? (
          <SMSButton
            testID="staff-home-users-button"
            title="User Management"
            variant="secondary"
            leftIcon={<Users size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/users' as never)}
            fullWidth
          />
        ) : null}
        <SMSButton
          title="Attendance Check-In"
          variant="secondary"
          onPress={() => router.push('/(staff)/attendance')}
          fullWidth
        />
        <SMSButton
          title="Leave Requests"
          variant="outline"
          onPress={() => router.push('/(staff)/leave')}
          fullWidth
        />
      </View>
      <BranchSwitcherModal visible={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </FeaturePlaceholderScreen>
  );
}

export function StaffMoreScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { user, role, logout } = useAuth();
  const { selectedOrganization, selectedBranch } = useBranch();
  const { can, canAny, canAccessRoute } = usePermission();
  const { themeMode, accentColor, fontFamily, openThemeModal } = useTheme();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const isSuperAdmin = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateOrg = can('organizations.create');
  const canManageUsers = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
    ],
    requiredPermission: 'users.view',
  });
  const canManageBranches =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'branches.view',
    });
  const canSeeCalendar = canAny(['appointments.view', 'staff_schedule.view']);
  const canSeeQueue = canAny(['appointments.view', 'pos.view']);
  const canSeeCustomers = canAny(['customers.view']);

  const handleSignOut = () => {
    void logout().then(() => router.replace('/(auth)/login'));
  };

  const contextSubtitle = isSuperAdmin
    ? 'SaaS Platform Owner'
    : `${selectedOrganization?.name ?? user?.organizationName ?? 'Salon Organization'} • ${selectedBranch?.name ?? 'All Branches'}`;

  return (
    <SMSScreen
      scrollable
      header={
        <SMSHeader
          title="More"
          subtitle={isSuperAdmin ? 'Platform & Account Directory' : 'Operations & Account'}
        />
      }
    >
      <SMSCard variant="elevated" style={styles.profileCard}>
        <View style={styles.profileRow}>
          <SMSAvatar
            name={user?.displayName ?? 'Team Member'}
            size="md"
            goldRing={isSuperAdmin || isOwner}
          />
          <View style={styles.profileInfo}>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.md,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {user?.displayName ?? 'Team Member'}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                marginTop: 2,
              }}
            >
              {contextSubtitle}
            </Text>
          </View>
          <SMSBadge
            label={isSuperAdmin ? 'Super Admin' : (role ?? 'Staff')}
            variant={isSuperAdmin ? 'gold' : 'primary'}
            size="sm"
          />
        </View>
      </SMSCard>

      <View style={styles.menuList}>
        {isSuperAdmin ? (
          <>
            <SMSMenuItem
              testID="more-sa-organisations-button"
              title="Organisations & Setup"
              subtitle="Manage registered salons, plans & marketplace"
              icon={({ color, size }) => <Building2 size={size} color={color} />}
              onPress={() => router.push('/(staff)/organisations' as never)}
            />
            {canCreateOrg ? (
              <SMSMenuItem
                testID="more-sa-create-organisation-button"
                title="Create New Organisation"
                subtitle="Provision a new tenant salon & owner account"
                icon={({ color, size }) => <Plus size={size} color={color} />}
                onPress={() => router.push('/(staff)/organisations/create' as never)}
              />
            ) : null}
            <SMSMenuItem
              testID="more-sa-roles-button"
              title="Roles & Access Control"
              subtitle="Manage role permissions, module scopes & staff overrides"
              icon={({ color, size }) => <Shield size={size} color={color} />}
              onPress={() => router.push('/(staff)/roles' as never)}
            />
            {canManageUsers ? (
              <SMSMenuItem
                testID="more-sa-users-button"
                title="User Management"
                subtitle="Accounts, invitations, status & role assignments"
                icon={({ color, size }) => <Users size={size} color={color} />}
                onPress={() => router.push('/(staff)/users' as never)}
              />
            ) : null}
          </>
        ) : (
          <>
            {isOwner ? (
              <>
                <SMSMenuItem
                  testID="more-owner-organisation-button"
                  title="My Organization Setup"
                  subtitle="Business profile, tax, regional & opening hours"
                  icon={({ color, size }) => <Settings2 size={size} color={color} />}
                  onPress={() => router.push('/(onboarding)/business?mode=edit')}
                />
                <SMSMenuItem
                  testID="more-branch-switcher-button"
                  title="Switch Active Branch"
                  subtitle={selectedBranch?.name ?? 'Choose salon location'}
                  badge={selectedBranch?.code ?? undefined}
                  icon={({ color, size }) => <ArrowLeftRight size={size} color={color} />}
                  onPress={() => setSwitcherOpen(true)}
                />
              </>
            ) : null}

            {canManageBranches ? (
              <SMSMenuItem
                testID="more-branches-button"
                title="Branch Management"
                subtitle="Salon locations, hours & settings"
                icon={({ color, size }) => <Store size={size} color={color} />}
                onPress={() => router.push('/(staff)/branches' as never)}
              />
            ) : null}

            {canManageUsers ? (
              <SMSMenuItem
                testID="more-users-button"
                title="User Management"
                subtitle="Team logins, invitations & role assignments"
                icon={({ color, size }) => <Users size={size} color={color} />}
                onPress={() => router.push('/(staff)/users' as never)}
              />
            ) : null}

            {canSeeCalendar ? (
              <SMSMenuItem
                testID="more-calendar-button"
                title="Appointments"
                icon={({ color, size }) => <CalendarDays size={size} color={color} />}
                onPress={() => router.push('/(staff)/(tabs)/calendar')}
              />
            ) : null}

            {canSeeQueue ? (
              <SMSMenuItem
                testID="more-queue-button"
                title="Queue & Billing"
                icon={({ color, size }) => <ListChecks size={size} color={color} />}
                onPress={() => router.push('/(staff)/(tabs)/queue')}
              />
            ) : null}

            {canSeeCustomers ? (
              <SMSMenuItem
                testID="more-customers-button"
                title="Customers"
                icon={({ color, size }) => <Users size={size} color={color} />}
                onPress={() => router.push('/(staff)/(tabs)/customers')}
              />
            ) : null}

            <SMSMenuItem
              testID="more-attendance-button"
              title="Attendance"
              icon={({ color, size }) => <Clock size={size} color={color} />}
              onPress={() => router.push('/(staff)/attendance')}
            />
            <SMSMenuItem
              testID="more-leave-button"
              title="Leave Management"
              icon={({ color, size }) => <CalendarCheck2 size={size} color={color} />}
              onPress={() => router.push('/(staff)/leave')}
            />
          </>
        )}

        <SMSMenuItem
          testID="more-customize-theme-button"
          title="Customize Theme"
          subtitle={`${accentColor} • ${themeMode} • ${fontFamily}`}
          icon={({ color, size }) => <Palette size={size} color={color} />}
          onPress={openThemeModal}
        />

        <SMSMenuItem
          testID="more-settings-button"
          title={isSuperAdmin ? 'Platform Context & Settings' : 'Settings'}
          subtitle="Theme, branch & organization context"
          icon={({ color, size }) => <Settings size={size} color={color} />}
          onPress={() => router.push('/(staff)/settings')}
        />

        <SMSMenuItem
          testID="staff-more-logout-button"
          title="Sign Out"
          tone="danger"
          icon={({ color, size }) => <LogOut size={size} color={color} />}
          onPress={handleSignOut}
        />
      </View>
      <BranchSwitcherModal visible={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  actions: { gap: 10 },
  profileCard: { marginBottom: 14 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileInfo: { flex: 1 },
  menuList: { gap: 10, paddingBottom: 12 },
});
