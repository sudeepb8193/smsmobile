import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsApiError } from '@/lib/api/errors';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { RoutePermissionGate, authApi } from '@/features/auth';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff';
import { superAdminOrganisationApi } from '@/features/super-admin-organisations';
import {
  PermissionCatalogScreen,
  RoleManagementScreen,
  StaffOverridesScreen,
  rolePermissionApi,
  type ModulePermissionGroup,
  type PermissionCatalogItem,
  type RoleBranchOption,
  type RoleSummary,
  type StaffOverrideItem,
} from '@/features/role-permission';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    canGoBack: () => true,
  }),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

const ORG_ID = 'cae05383-7b0c-428c-9652-ff509221aba8';

const superAdminUser: AuthenticatedUser = {
  id: 'sa-1',
  displayName: 'Platform SaaS Owner',
  email: 'superadmin@salonflow.in',
  organizationId: null,
  organizationName: null,
  organizationLogo: null,
  businessType: null,
  organization: null,
  status: 'active',
  role: 'Super Admin',
  roleSlug: 'super-admin',
  roles: ['super-admin'],
  permissions: ['organizations.view', 'roles.view'],
  effectivePermissions: [],
};

const ownerUser: AuthenticatedUser = {
  ...superAdminUser,
  id: 'owner-1',
  displayName: 'Salon Owner',
  email: 'owner@salon.in',
  organizationId: ORG_ID,
  organizationName: 'Glamour Salon',
  organization: { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['branches.view', 'organizations.view'],
};

const mockRoles: RoleSummary[] = [
  {
    id: 'role-custom-1',
    name: 'Senior Stylist Lead',
    description: 'Leads styling floor operations',
    roleType: 'custom',
    isSystem: false,
    status: 'active',
    activeUsersCount: 2,
    permissionsCount: 1,
    updatedAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'role-sys-1',
    name: 'Front Desk',
    description: 'Standard reception role',
    roleType: 'system',
    isSystem: true,
    status: 'active',
    activeUsersCount: 5,
    permissionsCount: 4,
    updatedAt: '2026-06-01T10:00:00.000Z',
  },
];

const mockBranches: RoleBranchOption[] = [
  { id: 'br-1', name: 'Downtown Studio', code: 'DT' },
  { id: 'br-2', name: 'Uptown Lounge', code: 'UT' },
];

const mockTemplateModules: ModulePermissionGroup[] = [
  {
    moduleCode: 'appointments',
    moduleLabel: 'Appointments & Booking',
    description: 'Appointment scheduling and calendar access',
    permissions: [
      {
        key: 'appointments.view',
        permissionKey: 'appointments.view',
        label: 'View Appointments',
        action: 'view',
      },
      {
        key: 'appointments.create',
        permissionKey: 'appointments.create',
        label: 'Create Appointments',
        action: 'create',
      },
      {
        key: 'appointments.delete',
        permissionKey: 'appointments.delete',
        label: 'Delete Appointments',
        action: 'delete',
      },
    ],
  },
  {
    moduleCode: 'staff',
    moduleLabel: 'Staff & HR Directory',
    description: 'Module 05 granular employee permissions',
    permissions: [
      {
        key: 'staff.view',
        permissionKey: 'staff.view',
        label: 'View Staff Directory',
        action: 'view',
      },
      {
        key: 'staff.profile.edit',
        permissionKey: 'staff.profile.edit',
        label: 'Edit Staff Profiles',
        action: 'edit',
      },
      {
        key: 'staff.documents.upload',
        permissionKey: 'staff.documents.upload',
        label: 'Upload Documents',
        action: 'create',
      },
    ],
  },
];

const mockAssignmentsResponse = {
  role: mockRoles[0]!,
  modules: [],
  versionToken: 'ver-100',
  assignments: [
    {
      permissionKey: 'staff.view',
      moduleCode: 'staff',
      moduleLabel: 'Staff & HR Directory',
      action: 'view',
      label: 'View Staff Directory',
      scope: 'all_branches' as const,
      restrictedBranches: [],
    },
  ],
};

const mockCatalog: PermissionCatalogItem[] = [
  {
    permissionKey: 'appointments.view',
    label: 'View Appointments',
    action: 'view',
    moduleCode: 'appointments',
    moduleLabel: 'Appointments & Booking',
    description: 'Read appointment schedules',
  },
  {
    permissionKey: 'appointments.create',
    label: 'Create Appointments',
    action: 'create',
    moduleCode: 'appointments',
    moduleLabel: 'Appointments & Booking',
    description: 'Book customer slots',
  },
  {
    permissionKey: 'pos.export',
    label: 'Export Invoices',
    action: 'export',
    moduleCode: 'pos',
    moduleLabel: 'POS & Billing',
    description: 'Download CSV invoices',
    isLegacy: true,
  },
];

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  activeClients.push(queryClient);

  return render(
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SmsThemeProvider>{ui}</SmsThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('Role & Permission Management (Super Admin Web Parity)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'AUTHENTICATED',
      user: superAdminUser,
      authError: null,
      requiresOnboarding: false,
      requiresProfileLinkVerification: false,
    });
    jest.spyOn(superAdminOrganisationApi, 'list').mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 5, totalPages: 1 },
    });
    jest
      .spyOn(superAdminOrganisationApi, 'getMarketplaceSetting')
      .mockResolvedValue({ marketplaceEnabled: false });
    jest.spyOn(authApi, 'getMe').mockResolvedValue(superAdminUser);
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('exposes Roles & Access Control strictly to SUPER_ADMIN and blocks OWNER', async () => {
    jest.spyOn(rolePermissionApi, 'listRoles').mockResolvedValue({ roles: mockRoles });
    jest.spyOn(rolePermissionApi, 'getMatrixTemplate').mockResolvedValue(mockTemplateModules);
    jest
      .spyOn(rolePermissionApi, 'getRolePermissions')
      .mockResolvedValue(mockAssignmentsResponse);
    jest.spyOn(rolePermissionApi, 'getBranches').mockResolvedValue(mockBranches);

    // 1. SUPER_ADMIN sees entries on StaffHomeScreen & StaffMoreScreen
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('sa-open-roles-button')).toBeTruthy();

    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-sa-roles-button')).toBeTruthy();

    // 2. OWNER cannot see entries and is blocked by RoutePermissionGate
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
    });

    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.queryByTestId('sa-open-roles-button')).toBeNull();

    await renderWithProviders(
      <RoutePermissionGate policy={{ allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN] }}>
        <RoleManagementScreen />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('hydrates matrix-template + assignments, enforces View-dependency, and saves exact AssignRolePermissionsDto', async () => {
    jest.spyOn(rolePermissionApi, 'listRoles').mockResolvedValue({ roles: mockRoles });
    jest.spyOn(rolePermissionApi, 'getMatrixTemplate').mockResolvedValue(mockTemplateModules);
    jest
      .spyOn(rolePermissionApi, 'getRolePermissions')
      .mockResolvedValue(mockAssignmentsResponse);
    jest.spyOn(rolePermissionApi, 'getBranches').mockResolvedValue(mockBranches);

    const assignSpy = jest
      .spyOn(rolePermissionApi, 'assignRolePermissions')
      .mockResolvedValue({
        ...mockAssignmentsResponse,
        versionToken: 'ver-101',
      });

    await renderWithProviders(<RoleManagementScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('perm-toggle-appointments.create')).toBeTruthy();
    });

    // Toggling non-view permission ON auto-grants `.view`
    await fireEvent.press(screen.getByTestId('perm-toggle-appointments.create'));
    expect(
      screen.getByTestId('perm-toggle-appointments.view').props.accessibilityState.checked,
    ).toBe(true);
    expect(
      screen.getByTestId('perm-toggle-appointments.create').props.accessibilityState.checked,
    ).toBe(true);

    // Toggling `.view` OFF revokes dependent permissions in module
    await fireEvent.press(screen.getByTestId('perm-toggle-appointments.view'));
    expect(
      screen.getByTestId('perm-toggle-appointments.create').props.accessibilityState.checked,
    ).toBe(false);

    // Re-enable appointments.create and configure restricted_branches
    await fireEvent.press(screen.getByTestId('perm-toggle-appointments.create'));
    await fireEvent.press(screen.getByTestId('scope-appointments-restricted_branches'));

    // Try saving without choosing any branch -> should fail validation & not call API
    await fireEvent.press(screen.getByTestId('save-role-permissions-btn'));
    await waitFor(() => {
      expect(assignSpy).not.toHaveBeenCalled();
    });

    // Select Downtown branch and save
    await fireEvent.press(screen.getByTestId('restricted-branch-appointments-br-1'));
    await fireEvent.press(screen.getByTestId('save-role-permissions-btn'));

    await waitFor(() => {
      expect(assignSpy).toHaveBeenCalledTimes(1);
    });

    expect(assignSpy).toHaveBeenCalledWith(
      'role-custom-1',
      {
        expectedUpdatedAt: 'ver-100',
        permissions: expect.arrayContaining([
          {
            permissionKey: 'appointments.view',
            scope: 'restricted_branches',
            restrictedBranchIds: ['br-1'],
          },
          {
            permissionKey: 'appointments.create',
            scope: 'restricted_branches',
            restrictedBranchIds: ['br-1'],
          },
          {
            permissionKey: 'staff.view',
            scope: 'all_branches',
            restrictedBranchIds: [],
          },
        ]),
      },
      true,
    );
  });

  it('surfaces concurrency conflict banner on 409 response and supports role creation & Module 05 accordion', async () => {
    jest.spyOn(rolePermissionApi, 'listRoles').mockResolvedValue({ roles: mockRoles });
    jest.spyOn(rolePermissionApi, 'getMatrixTemplate').mockResolvedValue(mockTemplateModules);
    jest
      .spyOn(rolePermissionApi, 'getRolePermissions')
      .mockResolvedValue({ ...mockAssignmentsResponse, versionToken: 'ver-stale' });
    jest.spyOn(rolePermissionApi, 'getBranches').mockResolvedValue(mockBranches);

    const createRoleSpy = jest.spyOn(rolePermissionApi, 'createRole').mockResolvedValue({
      id: 'role-new-2',
      name: 'QA Lead',
      roleType: 'custom',
      status: 'active',
    });

    jest.spyOn(rolePermissionApi, 'assignRolePermissions').mockRejectedValue(
      new SmsApiError({
        statusCode: 409,
        code: 'CONCURRENCY_CONFLICT',
        message: 'Permissions modified concurrently by another Super Admin',
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(<RoleManagementScreen />);

    await waitFor(() => {
      expect(screen.getByText('1. Employee Profile & Identity')).toBeTruthy();
    });

    // Toggle Module 05 staff permission and hit Save -> triggers 409 conflict banner
    await fireEvent.press(screen.getByTestId('staff-perm-staff.profile.edit'));
    await fireEvent.press(screen.getByTestId('save-role-permissions-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('matrix-concurrency-banner')).toBeTruthy();
    });

    // Open Create Role modal and create role
    await fireEvent.press(screen.getByTestId('open-create-role-modal-btn'));
    await fireEvent.changeText(screen.getByTestId('create-role-name-input'), 'QA Lead');
    await fireEvent.press(screen.getByTestId('submit-create-role-button'));

    await waitFor(() => {
      expect(createRoleSpy).toHaveBeenCalledWith(
        {
          name: 'QA Lead',
          description: undefined,
          cloneFromRoleId: undefined,
        },
        true,
      );
    });
  });

  it('filters Permission Catalog by search query', async () => {
    jest.spyOn(rolePermissionApi, 'listPermissions').mockResolvedValue(mockCatalog);

    await renderWithProviders(<PermissionCatalogScreen />);

    await waitFor(() => {
      expect(screen.getByText('appointments.view')).toBeTruthy();
      expect(screen.getByText('pos.export')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('catalog-search-input'), 'pos.export');

    await waitFor(() => {
      expect(screen.queryByText('appointments.view')).toBeNull();
      expect(screen.getByText('pos.export')).toBeTruthy();
    });
  });

  it('looks up staff member, creates a staff permission override, and deletes an existing override', async () => {
    const existingOverride: StaffOverrideItem = {
      id: 'ovr-1',
      staffId: 'staff-uuid-1',
      permissionKey: 'appointments.delete',
      permissionLabel: 'Delete Appointments',
      overrideType: 'grant',
      branchName: 'Downtown Studio',
      reason: 'Holiday floor supervisor coverage',
      expiresAt: null,
    };

    jest.spyOn(rolePermissionApi, 'listPermissions').mockResolvedValue(mockCatalog);
    jest.spyOn(rolePermissionApi, 'getBranches').mockResolvedValue(mockBranches);
    jest.spyOn(rolePermissionApi, 'getStaffOverrides').mockResolvedValue({
      staff: {
        id: 'staff-uuid-1',
        employeeCode: 'EMP-007',
        fullName: 'Aisha Kapoor',
        branchName: 'Downtown Studio',
        email: 'aisha@salon.in',
      },
      overrides: [existingOverride],
    });
    jest.spyOn(rolePermissionApi, 'getEffectivePermissions').mockResolvedValue({
      staff: null,
      effectivePermissions: [
        {
          permissionKey: 'appointments.delete',
          label: 'Delete Appointments',
          branchScope: 'all_branches',
          isStaffOverrideGrant: true,
        },
      ],
      resolvedCount: 1,
    });
    const createOverrideSpy = jest
      .spyOn(rolePermissionApi, 'createStaffOverride')
      .mockResolvedValue({
        ...existingOverride,
        id: 'ovr-2',
        permissionKey: 'appointments.create',
      });
    const deleteOverrideSpy = jest
      .spyOn(rolePermissionApi, 'deleteStaffOverride')
      .mockResolvedValue({ message: 'Deleted' });

    await renderWithProviders(<StaffOverridesScreen />);

    await fireEvent.changeText(screen.getByTestId('staff-lookup-input'), 'EMP-007');
    await fireEvent.press(screen.getByTestId('staff-lookup-button'));

    await waitFor(() => {
      expect(screen.getByText('Aisha Kapoor')).toBeTruthy();
      expect(screen.getByText('Holiday floor supervisor coverage')).toBeTruthy();
    });

    // Open Add Exception modal & submit
    await fireEvent.press(screen.getByTestId('open-add-override-modal-btn'));
    await fireEvent.press(screen.getByTestId('override-perm-option-appointments.create'));
    await fireEvent.changeText(
      screen.getByTestId('override-reason-input'),
      'Temporary booking relief',
    );
    await fireEvent.press(screen.getByTestId('submit-staff-override-button'));

    await waitFor(() => {
      expect(createOverrideSpy).toHaveBeenCalledWith('staff-uuid-1', {
        staffId: 'staff-uuid-1',
        permissionKey: 'appointments.create',
        overrideType: 'grant',
        branchId: null,
        reason: 'Temporary booking relief',
        expiresAt: null,
      });
    });

    // Delete override
    await fireEvent.press(screen.getByTestId('delete-override-btn-ovr-1'));
    await waitFor(() => {
      expect(screen.getByTestId('delete-override-dialog')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Remove Override'));

    await waitFor(() => {
      expect(deleteOverrideSpy).toHaveBeenCalledWith('staff-uuid-1', 'ovr-1');
    });
  });
});
