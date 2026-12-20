import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsApiError } from '@/lib/api/errors';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { RoutePermissionGate, authApi } from '@/features/auth';
import { branchApi } from '@/features/branches';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff';
import { superAdminOrganisationApi } from '@/features/super-admin-organisations';
import {
  AcceptInviteScreen,
  UserDetailsScreen,
  UserManagementScreen,
  userApi,
  type AvailableRoleOption,
  type UserSummary,
} from '@/features/user';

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
const ROLE_FRONT_DESK = '11111111-1111-4111-8111-111111111111';
const ROLE_STYLIST = '22222222-2222-4222-8222-222222222222';

const ownerUser: AuthenticatedUser = {
  id: 'owner-1',
  displayName: 'Olivia Owner',
  email: 'owner@salon.in',
  organizationId: ORG_ID,
  organizationName: 'Glamour Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
  status: 'active',
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: [
    'users.view',
    'users.create',
    'users.edit',
    'users.delete',
    'branches.view',
  ],
  effectivePermissions: [],
};

const branchManagerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'bm-1',
  displayName: 'Mia Manager',
  email: 'mia@salon.in',
  role: 'Branch Manager',
  roleSlug: 'branch-manager',
  roles: ['branch-manager'],
  permissions: ['users.view', 'users.create', 'users.edit', 'branches.view'],
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'fd-1',
  displayName: 'Fiona FrontDesk',
  email: 'fiona@salon.in',
  role: 'Front Desk',
  roleSlug: 'front-desk',
  roles: ['front-desk'],
  permissions: ['appointments.view'],
};

const mockRoles: AvailableRoleOption[] = [
  { id: ROLE_FRONT_DESK, name: 'Front Desk', slug: 'front-desk', status: 'active' },
  { id: ROLE_STYLIST, name: 'Service Staff', slug: 'service-staff', status: 'active' },
];

const user1: UserSummary = {
  id: 'u-1',
  displayName: 'Rachel Green',
  email: 'rachel@salon.in',
  phoneCountryCode: '+91',
  phoneNumber: '9876543210',
  status: 'active',
  primaryRole: { id: ROLE_FRONT_DESK, name: 'Front Desk', slug: 'front-desk' },
  activeRoles: [
    {
      id: ROLE_FRONT_DESK,
      roleId: ROLE_FRONT_DESK,
      name: 'Front Desk',
      isPrimary: true,
      assignedAt: '2026-06-01T10:00:00.000Z',
      assignedBy: 'Olivia Owner',
    },
  ],
  homeBranch: { id: 'br-1', name: 'Downtown Studio', code: 'DT' },
};

const user2: UserSummary = {
  id: 'u-2',
  displayName: 'Monica Geller',
  email: 'monica@salon.in',
  status: 'pending_invite',
  isInviteExpired: false,
  primaryRole: { id: ROLE_STYLIST, name: 'Service Staff', slug: 'service-staff' },
  activeRoles: [],
};

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
  activeClients.push(client);
  return render(
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <SmsThemeProvider>{ui}</SmsThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('User Management & Access Control (Web Parity + RBAC)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await act(async () => {
      useAuthStore.setState({
        status: 'AUTHENTICATED',
        user: ownerUser,
        authError: null,
        requiresOnboarding: false,
        requiresProfileLinkVerification: false,
      });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon' },
        selectedBranch: null,
        availableBranches: [{ id: 'br-1', name: 'Downtown Studio', code: 'DT' }],
      });
    });

    jest.spyOn(authApi, 'getMe').mockResolvedValue(ownerUser);
    jest.spyOn(superAdminOrganisationApi, 'list').mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 5, totalPages: 1 },
    });
    jest.spyOn(branchApi, 'list').mockResolvedValue({
      data: [{ id: 'br-1', name: 'Downtown Studio', code: 'DT', organizationId: ORG_ID, status: 'active' } as never],
      meta: { total: 1, page: 1, limit: 50, totalPages: 1 },
    });
    jest.spyOn(userApi, 'getAvailableRoles').mockResolvedValue(mockRoles);
    jest.spyOn(userApi, 'getUsers').mockResolvedValue({
      items: [user1],
      pagination: { totalRecords: 1, totalPages: 1, page: 1, limit: 15 },
    });
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC route & role-mutation restrictions across Owner, Branch Manager, and Front Desk', async () => {
    // 1. OWNER sees User Management and Bulk Assign
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-users-button')).toBeTruthy();

    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-users-button')).toBeTruthy();

    await renderWithProviders(<UserManagementScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('open-bulk-assign-btn')).toBeTruthy();
      expect(screen.getByTestId('open-invite-user-btn')).toBeTruthy();
    });

    // 2. BRANCH_MANAGER can access User Management, CANNOT Bulk Assign (Owner/SuperAdmin only)
    await act(async () => {
      useAuthStore.setState({ user: branchManagerUser });
    });
    await renderWithProviders(<UserManagementScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('open-invite-user-btn')).toBeTruthy();
    });
    expect(screen.queryByTestId('open-bulk-assign-btn')).toBeNull();

    // 3. FRONT_DESK is blocked from User Management route
    await act(async () => {
      useAuthStore.setState({ user: frontDeskUser });
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-users-button')).toBeNull();

    await renderWithProviders(
      <RoutePermissionGate
        policy={{
          allowedRoles: [
            OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
            OFFICIAL_ROLE_SLUGS.OWNER,
            OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          ],
          requiredPermission: 'users.view',
        }}
      >
        <UserManagementScreen />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('supports infinite scroll pagination and inviting a user with setup link generation', async () => {
    const getUsersSpy = jest
      .spyOn(userApi, 'getUsers')
      .mockImplementation(async (filters) => {
        if ((filters?.page ?? 1) === 1) {
          return {
            items: [user1],
            pagination: { totalRecords: 2, totalPages: 2, page: 1, limit: 1 },
          };
        }
        return {
          items: [user2],
          pagination: { totalRecords: 2, totalPages: 2, page: 2, limit: 1 },
        };
      });

    const inviteSpy = jest.spyOn(userApi, 'inviteUser').mockResolvedValue({
      id: 'u-3',
      displayName: 'Phoebe Buffay',
      email: 'phoebe@salon.in',
      inviteToken: 'tok-xyz-123',
      inviteExpiresAt: '2026-06-30T00:00:00.000Z',
    });

    await renderWithProviders(<UserManagementScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('user-card-u-1')).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('users-infinite-list'), 'endReached');

    await waitFor(() => {
      expect(screen.getByTestId('user-card-u-2')).toBeTruthy();
    });
    expect(getUsersSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));

    // Open Invite User modal & submit
    await fireEvent.press(screen.getByTestId('open-invite-user-btn'));
    await fireEvent.changeText(
      screen.getByTestId('invite-display-name-input'),
      'Phoebe Buffay',
    );
    await fireEvent.changeText(
      screen.getByTestId('invite-email-input'),
      'phoebe@salon.in',
    );
    await fireEvent.press(screen.getByTestId(`invite-role-option-${ROLE_STYLIST}`));
    await fireEvent.press(screen.getByTestId('submit-invite-user-button'));

    await waitFor(() => {
      expect(inviteSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          displayName: 'Phoebe Buffay',
          email: 'phoebe@salon.in',
          roleId: ROLE_STYLIST,
          organizationId: ORG_ID,
        }),
      );
      expect(screen.getByTestId('invite-generated-banner')).toBeTruthy();
    });
  });

  it('handles UserDetails role removal blocker, historical delete blocker -> deactivate fallback, and self-deactivation guard', async () => {
    jest.spyOn(userApi, 'getUserById').mockResolvedValue(user1);
    jest.spyOn(userApi, 'getUserRoleDetails').mockResolvedValue({
      activeRoles: user1.activeRoles!,
      historicalRoles: [],
      effectivePermissions: [
        {
          id: 'p-1',
          permissionKey: 'appointments.view',
          label: 'View Appointments',
          action: 'view',
          moduleCode: 'appointments',
          moduleLabel: 'Appointments',
          grantedByRoles: [
            { roleId: ROLE_FRONT_DESK, roleName: 'Front Desk', isPrimary: true },
          ],
        },
      ],
    });
    jest.spyOn(userApi, 'getRoleRemovalImpact').mockResolvedValue({
      isLastRole: true,
      lostPermissionsCount: 1,
      lostPermissions: [],
    });
    jest.spyOn(userApi, 'deleteUser').mockRejectedValue(
      new SmsApiError({
        statusCode: 409,
        code: 'HISTORICAL_RECORDS_EXIST',
        message: 'Cannot delete user with historical records',
        dependencies: { appointmentsCount: 12 },
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(<UserDetailsScreen userId="u-1" />);

    await waitFor(() => {
      expect(screen.getByTestId('user-details-name')).toBeTruthy();
      expect(screen.getByText('View Appointments')).toBeTruthy();
    });

    // Attempt removing last role -> triggers last role blocker
    await fireEvent.press(screen.getByTestId(`remove-role-${ROLE_FRONT_DESK}`));
    await waitFor(() => {
      expect(screen.getByTestId('last-role-blocked-banner')).toBeTruthy();
    });

    // Close impact modal -> open Delete -> triggers dependency blocker -> switch to Deactivate
    await fireEvent.press(screen.getByText('Close'));
    await fireEvent.press(screen.getByTestId('details-delete-user-btn'));
    await fireEvent.press(screen.getByTestId('confirm-delete-user-button'));

    await waitFor(() => {
      expect(screen.getByTestId('delete-user-blocker-box')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('deactivate-instead-button'));
    expect(screen.getByTestId('change-status-modal')).toBeTruthy();

    // Self-deactivation guard check when viewing own user
    jest.spyOn(userApi, 'getUserById').mockResolvedValue({
      ...user1,
      id: ownerUser.id,
      displayName: ownerUser.displayName,
    });
    await renderWithProviders(<UserDetailsScreen userId={ownerUser.id} />);
    await waitFor(() => {
      expect(screen.getByTestId('details-status-btn')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('details-status-btn'));
    expect(screen.getByTestId('self-deactivate-guard-alert')).toBeTruthy();
  });

  it('supports BulkRoleAssignModal and AcceptInviteScreen token verification + activation', async () => {
    const bulkSpy = jest.spyOn(userApi, 'bulkAssignRoles').mockResolvedValue({
      roleName: 'Service Staff',
      assignedCount: 1,
      totalRequested: 1,
      skippedCount: 0,
    });

    await renderWithProviders(<UserManagementScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('open-bulk-assign-btn')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('open-bulk-assign-btn'));
    await fireEvent.press(screen.getByTestId(`bulk-role-option-${ROLE_STYLIST}`));
    await fireEvent.press(screen.getByTestId('bulk-user-check-u-1'));
    await fireEvent.press(screen.getByTestId('submit-bulk-assign-button'));

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenCalledWith({
        userIds: ['u-1'],
        roleId: ROLE_STYLIST,
        isPrimary: false,
      });
      expect(screen.getByTestId('bulk-assign-summary')).toBeTruthy();
    });

    // AcceptInviteScreen verification & activation
    jest.spyOn(userApi, 'verifyInviteToken').mockResolvedValue({
      valid: true,
      user: {
        displayName: 'Phoebe Buffay',
        email: 'phoebe@salon.in',
        organization: { name: 'Glamour Salon' },
      },
    });
    const acceptSpy = jest
      .spyOn(userApi, 'acceptInvite')
      .mockResolvedValue({ message: 'Activated' });

    await renderWithProviders(<AcceptInviteScreen token="tok-xyz-123" />);
    await waitFor(() => {
      expect(screen.getByTestId('accept-invite-password')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('accept-invite-password'), 'Salon@1234');
    await fireEvent.changeText(
      screen.getByTestId('accept-invite-confirm-password'),
      'Salon@1234',
    );
    await fireEvent.press(screen.getByTestId('accept-invite-submit-btn'));

    await waitFor(() => {
      expect(acceptSpy).toHaveBeenCalledWith({
        token: 'tok-xyz-123',
        password: 'Salon@1234',
      });
      expect(screen.getByTestId('invite-activated-card')).toBeTruthy();
    });
  });
});
