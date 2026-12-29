import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Armchair,
  ArrowLeftRight,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Clock,
  Layers,
  ListChecks,
  LogOut,
  Package,
  Palette,
  Plus,
  Scissors,
  Settings,
  Settings2,
  Shield,
  Sparkles,
  Store,
  Target,
  User,
  UserCheck,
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
  const canManageEmployees = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredPermission: 'staff.view',
  });
  const isServiceStaffOnly =
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF] }) &&
    !canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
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
  const canManageScheduling =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_schedule.view',
    });
  const canManageAttendance =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_attendance.view',
    });
  const canManageLeave =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_leave.view',
    });
  const canManageServiceCategories = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'service_categories.view',
  });
  const canManageServices = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'services.view',
  });
  const canManageServicePackages =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
      ],
      requiredPermission: 'service_packages.view',
    });
  const canManageAddons =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
        OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
      ],
      requiredPermission: 'addons.view',
    });
  const canManageResources = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
    ],
    requiredPermission: 'resource.view',
  });
  const canManageCustomers = canAccessRoute({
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
  });
  const canManageCustomerSegments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'customer_crm.segments_view',
  });
  const canManageLeads = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'leads.view',
  });
  const canManageAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredPermission: 'appointments.view',
  });
  const canViewMyAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredAnyPermissions: ['appointments.view', 'appointments.view_own'],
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
          {canManageEmployees ? (
            <SMSButton
              testID="sa-open-employees-button"
              title="Staff Management"
              variant="secondary"
              leftIcon={<UserCheck size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/employees' as never)}
              fullWidth
            />
          ) : null}
          {canManageServiceCategories ? (
            <SMSButton
              testID="sa-open-service-categories-button"
              title="Service Categories"
              variant="secondary"
              leftIcon={<Scissors size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/service-categories' as never)}
              fullWidth
            />
          ) : null}
          {canManageServices ? (
            <SMSButton
              testID="sa-open-services-button"
              title="Services"
              variant="secondary"
              leftIcon={<Sparkles size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/services' as never)}
              fullWidth
            />
          ) : null}
          {canManageResources ? (
            <SMSButton
              testID="sa-open-resources-button"
              title="Resource Management"
              variant="secondary"
              leftIcon={<Armchair size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/resources' as never)}
              fullWidth
            />
          ) : null}
          {canManageCustomers ? (
            <SMSButton
              testID="sa-open-customers-button"
              title="Customers"
              variant="secondary"
              leftIcon={<Users size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/(tabs)/customers')}
              fullWidth
            />
          ) : null}
          {canManageCustomerSegments ? (
            <SMSButton
              testID="sa-open-customer-segments-button"
              title="Customer Segments"
              variant="secondary"
              leftIcon={<Layers size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/customers/segments' as never)}
              fullWidth
            />
          ) : null}
          {canManageLeads ? (
            <SMSButton
              testID="sa-open-leads-button"
              title="Lead Management"
              variant="secondary"
              leftIcon={<Target size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/leads' as never)}
              fullWidth
            />
          ) : null}
          {canManageAppointments ? (
            <SMSButton
              testID="sa-open-appointments-button"
              title="Appointments"
              variant="secondary"
              leftIcon={<CalendarDays size={16} color={theme.colors.primary} />}
              onPress={() => router.push('/(staff)/appointments' as never)}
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
        {canManageEmployees ? (
          <SMSButton
            testID="staff-home-employees-button"
            title="Staff Management"
            variant="secondary"
            leftIcon={<UserCheck size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/employees' as never)}
            fullWidth
          />
        ) : null}
        {isServiceStaffOnly && can('staff.view') ? (
          <SMSButton
            testID="staff-home-my-profile-button"
            title="My Staff Profile"
            variant="secondary"
            leftIcon={<User size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/employees/me' as never)}
            fullWidth
          />
        ) : null}
        {canManageScheduling ? (
          <SMSButton
            testID="staff-home-scheduling-button"
            title="Staff Scheduling"
            variant="secondary"
            leftIcon={<CalendarRange size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/scheduling' as never)}
            fullWidth
          />
        ) : null}
        {isServiceStaffOnly && can('staff_schedule.view') ? (
          <SMSButton
            testID="staff-home-my-schedule-button"
            title="My Schedule"
            variant="secondary"
            leftIcon={<CalendarRange size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/scheduling/my-schedule' as never)}
            fullWidth
          />
        ) : null}
        {canManageAttendance ? (
          <SMSButton
            testID="staff-home-attendance-button"
            title="Staff Attendance"
            variant="secondary"
            leftIcon={<Clock size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/attendance' as never)}
            fullWidth
          />
        ) : null}
        {isServiceStaffOnly && can('staff_attendance.view') ? (
          <SMSButton
            testID="staff-home-my-attendance-button"
            title="My Attendance"
            variant="secondary"
            leftIcon={<Clock size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/attendance/my-attendance' as never)}
            fullWidth
          />
        ) : null}
        {canManageLeave ? (
          <SMSButton
            testID="staff-home-leave-button"
            title="Staff Leave"
            variant="secondary"
            leftIcon={<CalendarCheck2 size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/leave' as never)}
            fullWidth
          />
        ) : null}
        {canManageServiceCategories ? (
          <SMSButton
            testID="staff-home-service-categories-button"
            title="Service Categories"
            variant="secondary"
            leftIcon={<Scissors size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/service-categories' as never)}
            fullWidth
          />
        ) : null}
        {canManageServices ? (
          <SMSButton
            testID="staff-home-services-button"
            title="Services"
            variant="secondary"
            leftIcon={<Sparkles size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/services' as never)}
            fullWidth
          />
        ) : null}
        {canManageServicePackages ? (
          <SMSButton
            testID="staff-home-service-packages-button"
            title="Service Packages"
            variant="secondary"
            leftIcon={<Package size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/service-packages' as never)}
            fullWidth
          />
        ) : null}
        {canManageAddons ? (
          <SMSButton
            testID="staff-home-addons-button"
            title="Add-on Management"
            variant="secondary"
            leftIcon={<Layers size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/addons' as never)}
            fullWidth
          />
        ) : null}
        {canManageResources ? (
          <SMSButton
            testID="staff-home-resources-button"
            title="Resource Management"
            variant="secondary"
            leftIcon={<Armchair size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/resources' as never)}
            fullWidth
          />
        ) : null}
        {canManageCustomers ? (
          <SMSButton
            testID="staff-home-customers-button"
            title="Customers"
            variant="secondary"
            leftIcon={<Users size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/(tabs)/customers')}
            fullWidth
          />
        ) : null}
        {canManageCustomerSegments ? (
          <SMSButton
            testID="staff-home-customer-segments-button"
            title="Customer Segments"
            variant="secondary"
            leftIcon={<Layers size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/customers/segments' as never)}
            fullWidth
          />
        ) : null}
        {canManageLeads ? (
          <SMSButton
            testID="staff-home-leads-button"
            title="Lead Management"
            variant="secondary"
            leftIcon={<Target size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/leads' as never)}
            fullWidth
          />
        ) : null}
        {canManageAppointments ? (
          <SMSButton
            testID="staff-home-appointments-button"
            title="Appointment Management"
            variant="secondary"
            leftIcon={<CalendarDays size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/appointments' as never)}
            fullWidth
          />
        ) : null}
        {canViewMyAppointments ? (
          <SMSButton
            testID="staff-home-my-appointments-button"
            title="My Appointments"
            variant="secondary"
            leftIcon={<CalendarCheck2 size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/appointments/my' as never)}
            fullWidth
          />
        ) : null}
        {isServiceStaffOnly && can('staff_leave.view') ? (
          <SMSButton
            testID="staff-home-my-leave-button"
            title="My Leave"
            variant="secondary"
            leftIcon={<CalendarCheck2 size={16} color={theme.colors.primary} />}
            onPress={() => router.push('/(staff)/leave/my-leave' as never)}
            fullWidth
          />
        ) : null}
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
  const canManageEmployees = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredPermission: 'staff.view',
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
  const canManageScheduling =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_schedule.view',
    });
  const canManageAttendance =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_attendance.view',
    });
  const canManageLeave =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
      requiredPermission: 'staff_leave.view',
    });
  const canManageServiceCategories = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'service_categories.view',
  });
  const canManageServices = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'services.view',
  });
  const canManageServicePackages =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
      ],
      requiredPermission: 'service_packages.view',
    });
  const canManageAddons =
    !isSuperAdmin &&
    canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
        OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
        OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
      ],
      requiredPermission: 'addons.view',
    });
  const canManageResources = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
    ],
    requiredPermission: 'resource.view',
  });
  const canSeeCalendar = canAny(['appointments.view', 'appointments.view_own', 'staff_schedule.view']);
  const canManageAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredPermission: 'appointments.view',
  });
  const canViewMyAppointments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
    ],
    requiredAnyPermissions: ['appointments.view', 'appointments.view_own'],
  });
  const canSeeQueue = canAny(['appointments.view', 'pos.view']);
  const canSeeCustomers = canAny(['customers.view']);
  const canSeeCustomerSegments = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'customer_crm.segments_view',
  });
  const canSeeLeads = canAccessRoute({
    allowedRoles: [
      OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
      OFFICIAL_ROLE_SLUGS.OWNER,
      OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
      OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      OFFICIAL_ROLE_SLUGS.MARKETING_MANAGER,
    ],
    requiredPermission: 'leads.view',
  });
  const isServiceStaffOnly =
    canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF] }) &&
    !canAccessRoute({
      allowedRoles: [
        OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
        OFFICIAL_ROLE_SLUGS.OWNER,
        OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
        OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
        OFFICIAL_ROLE_SLUGS.FRONT_DESK,
      ],
    });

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
          testID="staff-more-header"
          title="More"
          subtitle={isSuperAdmin ? 'Platform & Account Directory' : 'Operations & Account'}
          rightAction={
            <SMSButton
              testID="staff-more-logout-button"
              title="Sign Out"
              accessibilityLabel="Sign Out"
              variant="secondary"
              size="sm"
              leftIcon={<LogOut size={14} color={theme.colors.danger} />}
              textStyle={{ color: theme.colors.danger }}
              onPress={handleSignOut}
            />
          }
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
            {canManageEmployees ? (
              <SMSMenuItem
                testID="more-sa-employees-button"
                title="Staff Management"
                subtitle="Employee directory, onboarding, profiles & branches"
                icon={({ color, size }) => <UserCheck size={size} color={color} />}
                onPress={() => router.push('/(staff)/employees' as never)}
              />
            ) : null}
            {canManageServiceCategories ? (
              <SMSMenuItem
                testID="more-sa-service-categories-button"
                title="Service Categories"
                subtitle="Taxonomy hierarchy, branch availability & portal media"
                icon={({ color, size }) => <Scissors size={size} color={color} />}
                onPress={() => router.push('/(staff)/service-categories' as never)}
              />
            ) : null}
            {canManageServices ? (
              <SMSMenuItem
                testID="more-sa-services-button"
                title="Services"
                subtitle="Master catalog, branch pricing, media, BOM & resources"
                icon={({ color, size }) => <Sparkles size={size} color={color} />}
                onPress={() => router.push('/(staff)/services' as never)}
              />
            ) : null}
            {canManageResources ? (
              <SMSMenuItem
                testID="more-sa-resources-button"
                title="Resource Management"
                subtitle="Resource types, physical stations, blocks & maintenance"
                icon={({ color, size }) => <Armchair size={size} color={color} />}
                onPress={() => router.push('/(staff)/resources' as never)}
              />
            ) : null}
            {canSeeCustomers ? (
              <SMSMenuItem
                testID="more-sa-customers-button"
                title="Customers"
                subtitle="Profiles, loyalty consent & client CRM"
                icon={({ color, size }) => <Users size={size} color={color} />}
                onPress={() => router.push('/(staff)/(tabs)/customers')}
              />
            ) : null}
            {canSeeCustomerSegments ? (
              <SMSMenuItem
                testID="more-sa-customer-segments-button"
                title="Customer Segments"
                subtitle="Dynamic rule audiences & curated lists"
                icon={({ color, size }) => <Layers size={size} color={color} />}
                onPress={() => router.push('/(staff)/customers/segments' as never)}
              />
            ) : null}
            {canSeeLeads ? (
              <SMSMenuItem
                testID="more-sa-leads-button"
                title="Lead Management"
                subtitle="Capture inquiries, Kanban pipeline & conversions"
                icon={({ color, size }) => <Target size={size} color={color} />}
                onPress={() => router.push('/(staff)/leads' as never)}
              />
            ) : null}
            {canManageAppointments ? (
              <SMSMenuItem
                testID="more-sa-appointments-button"
                title="Appointment Management"
                subtitle="Multi-service bookings, check-in, rescheduling & policies"
                icon={({ color, size }) => <CalendarDays size={size} color={color} />}
                onPress={() => router.push('/(staff)/appointments' as never)}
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

            {canManageEmployees ? (
              <SMSMenuItem
                testID="more-employees-button"
                title="Staff Management"
                subtitle="Employees, contacts, history, docs & branches"
                icon={({ color, size }) => <UserCheck size={size} color={color} />}
                onPress={() => router.push('/(staff)/employees' as never)}
              />
            ) : null}

            {canManageScheduling ? (
              <SMSMenuItem
                testID="more-scheduling-button"
                title="Staff Scheduling"
                subtitle="Shift templates, weekly rosters, overrides & blocked time"
                icon={({ color, size }) => <CalendarRange size={size} color={color} />}
                onPress={() => router.push('/(staff)/scheduling' as never)}
              />
            ) : null}

            {isServiceStaffOnly && can('staff_schedule.view') ? (
              <SMSMenuItem
                testID="more-my-schedule-button"
                title="My Schedule"
                subtitle="Weekly shifts, preferences, swaps & personal blocks"
                icon={({ color, size }) => <CalendarRange size={size} color={color} />}
                onPress={() => router.push('/(staff)/scheduling/my-schedule' as never)}
              />
            ) : null}

            {isServiceStaffOnly && can('staff.view') ? (
              <SMSMenuItem
                testID="more-my-profile-button"
                title="My Staff Profile"
                subtitle="View personal profile, history, docs & branches"
                icon={({ color, size }) => <User size={size} color={color} />}
                onPress={() => router.push('/(staff)/employees/me' as never)}
              />
            ) : null}

            {isServiceStaffOnly && canAny(['staff.view', 'staff_service.view']) ? (
              <SMSMenuItem
                testID="more-my-services-button"
                title="My Services & Specialties"
                subtitle="Bookable catalog services & verified skills"
                icon={({ color, size }) => <Scissors size={size} color={color} />}
                onPress={() => router.push('/(staff)/designations/my-services' as never)}
              />
            ) : null}

            {canManageAppointments ? (
              <SMSMenuItem
                testID="more-appointments-button"
                title="Appointment Management"
                subtitle="Bookings, check-in, rescheduling, no-show & policies"
                icon={({ color, size }) => <CalendarDays size={size} color={color} />}
                onPress={() => router.push('/(staff)/appointments' as never)}
              />
            ) : null}

            {canViewMyAppointments ? (
              <SMSMenuItem
                testID="more-my-appointments-button"
                title="My Appointments"
                subtitle="Your assigned bookings & service progress"
                icon={({ color, size }) => <CalendarCheck2 size={size} color={color} />}
                onPress={() => router.push('/(staff)/appointments/my' as never)}
              />
            ) : null}

            {canSeeCalendar ? (
              <SMSMenuItem
                testID="more-calendar-button"
                title="Calendar"
                icon={({ color, size }) => <CalendarRange size={size} color={color} />}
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
            {canSeeCustomerSegments ? (
              <SMSMenuItem
                testID="more-customer-segments-button"
                title="Customer Segments"
                subtitle="Dynamic rule audiences & curated outreach lists"
                icon={({ color, size }) => <Layers size={size} color={color} />}
                onPress={() => router.push('/(staff)/customers/segments' as never)}
              />
            ) : null}
            {canSeeLeads ? (
              <SMSMenuItem
                testID="more-leads-button"
                title="Lead Management"
                subtitle="Dashboard, follow-up queue & lead conversions"
                icon={({ color, size }) => <Target size={size} color={color} />}
                onPress={() => router.push('/(staff)/leads' as never)}
              />
            ) : null}

            {canManageAttendance ? (
              <SMSMenuItem
                testID="more-attendance-button"
                title="Staff Attendance"
                subtitle="Daily punches, kiosk, corrections & payroll locks"
                icon={({ color, size }) => <Clock size={size} color={color} />}
                onPress={() => router.push('/(staff)/attendance' as never)}
              />
            ) : null}

            {isServiceStaffOnly && can('staff_attendance.view') ? (
              <SMSMenuItem
                testID="more-my-attendance-button"
                title="My Attendance"
                subtitle="GPS clock in/out, shift status & correction requests"
                icon={({ color, size }) => <Clock size={size} color={color} />}
                onPress={() => router.push('/(staff)/attendance/my-attendance' as never)}
              />
            ) : null}
            {canManageLeave ? (
              <SMSMenuItem
                testID="more-leave-button"
                title="Staff Leave"
                subtitle="Policies, approvals, balances & blackout windows"
                icon={({ color, size }) => <CalendarCheck2 size={size} color={color} />}
                onPress={() => router.push('/(staff)/leave' as never)}
              />
            ) : null}
            {canManageServiceCategories ? (
              <SMSMenuItem
                testID="more-service-categories-button"
                title="Service Categories"
                subtitle="Taxonomy hierarchy, branch availability & portal media"
                icon={({ color, size }) => <Scissors size={size} color={color} />}
                onPress={() => router.push('/(staff)/service-categories' as never)}
              />
            ) : null}
            {canManageServices ? (
              <SMSMenuItem
                testID="more-services-button"
                title="Services"
                subtitle="Master catalog, branch pricing, media, BOM & resources"
                icon={({ color, size }) => <Sparkles size={size} color={color} />}
                onPress={() => router.push('/(staff)/services' as never)}
              />
            ) : null}
            {canManageServicePackages ? (
              <SMSMenuItem
                testID="more-service-packages-button"
                title="Service Packages"
                subtitle="Bundled treatments, branch rules & customer balances"
                icon={({ color, size }) => <Package size={size} color={color} />}
                onPress={() => router.push('/(staff)/service-packages' as never)}
              />
            ) : null}
            {canManageAddons ? (
              <SMSMenuItem
                testID="more-addons-button"
                title="Add-on Management"
                subtitle="Service extras, checkout upsells, service rules & commissions"
                icon={({ color, size }) => <Layers size={size} color={color} />}
                onPress={() => router.push('/(staff)/addons' as never)}
              />
            ) : null}
            {canManageResources ? (
              <SMSMenuItem
                testID="more-resources-button"
                title="Resource Management"
                subtitle="Resource types, physical stations, blocks & maintenance"
                icon={({ color, size }) => <Armchair size={size} color={color} />}
                onPress={() => router.push('/(staff)/resources' as never)}
              />
            ) : null}
            {isServiceStaffOnly && can('staff_leave.view') ? (
              <SMSMenuItem
                testID="more-my-leave-button"
                title="My Leave"
                subtitle="Personal leave quotas, requests & team calendar"
                icon={({ color, size }) => <CalendarCheck2 size={size} color={color} />}
                onPress={() => router.push('/(staff)/leave/my-leave' as never)}
              />
            ) : null}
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
