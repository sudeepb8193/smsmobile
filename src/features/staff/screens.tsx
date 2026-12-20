import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  CalendarCheck2,
  CalendarDays,
  Clock,
  ListChecks,
  LogOut,
  Plus,
  Settings,
  Settings2,
  Users,
} from 'lucide-react-native';
import { useAuth, useBranch, usePermission } from '@/hooks';
import { useSmsTheme } from '@/theme';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SMSHeader, SMSScreen } from '@/components/layout';
import { SMSAvatar, SMSBadge, SMSButton, SMSCard, SMSMenuItem } from '@/components/ui';
import { FeaturePlaceholderScreen } from '@/features/auth';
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

  const isSuperAdmin = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateOrg = can('organizations.create');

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
          <SMSButton
            testID="owner-my-organisation-button"
            title="My Organization Setup"
            variant="primary"
            leftIcon={<Building2 size={16} color={theme.colors.onPrimary} />}
            onPress={() => router.push('/(onboarding)/business?mode=edit')}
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
    </FeaturePlaceholderScreen>
  );
}

export function StaffMoreScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { user, role, logout } = useAuth();
  const { selectedOrganization, selectedBranch } = useBranch();
  const { can, canAny, canAccessRoute } = usePermission();

  const isSuperAdmin = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] });
  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateOrg = can('organizations.create');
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
          </>
        ) : (
          <>
            {isOwner ? (
              <SMSMenuItem
                testID="more-owner-organisation-button"
                title="My Organization Setup"
                subtitle="Business profile, tax, regional & opening hours"
                icon={({ color, size }) => <Settings2 size={size} color={color} />}
                onPress={() => router.push('/(onboarding)/business?mode=edit')}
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
