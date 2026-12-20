import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { apiClient } from '@/lib/api/client';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { RoutePermissionGate } from '@/features/auth';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff';
import {
  CreateOrganisationScreen,
  OrganisationDetailsScreen,
  OrganisationListScreen,
  superAdminOrganisationApi,
  type SuperAdminOrganisationItem,
} from '@/features/super-admin-organisations';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
let mockRouteParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockRouteParams,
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
  permissions: [
    'organizations.view',
    'organizations.create',
    'organizations.edit',
    'organizations.delete',
  ],
  effectivePermissions: [],
};

const ownerUser: AuthenticatedUser = {
  ...superAdminUser,
  id: 'owner-1',
  displayName: 'Salon Owner',
  email: 'owner@salon.in',
  organizationId: ORG_ID,
  organizationName: 'Glamour Salon & Spa',
  organization: { id: ORG_ID, name: 'Glamour Salon & Spa', status: 'active' },
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['organizations.view', 'organizations.edit', 'branches.view'],
};

const managerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'mgr-1',
  displayName: 'Branch Manager',
  email: 'mgr@salon.in',
  role: 'Branch Manager',
  roleSlug: 'branch-manager',
  roles: ['branch-manager'],
  permissions: ['branches.view', 'staff.view'],
};

const sampleOrganisation: SuperAdminOrganisationItem = {
  id: ORG_ID,
  name: 'Glamour Salon & Spa',
  code: 'GLAM01',
  slug: 'glamour-salon',
  businessType: 'salon',
  operatingMode: 'CENTRAL_MARKETPLACE',
  marketplaceListingStatus: 'published',
  email: 'hello@glamour.in',
  phone: '+919876543210',
  status: 'active',
  createdAt: '2026-01-10T00:00:00.000Z',
  subscription: {
    planName: 'Pro',
    maxBranches: 5,
    maxUsers: 25,
    status: 'active',
  },
  users: [
    {
      id: 'owner-1',
      displayName: 'Olivia Owner',
      email: 'olivia@glamour.in',
      phoneNumber: '+919876543210',
      status: 'active',
      userRolesAssignedToMe: [{ role: { id: 'r1', name: 'Owner', slug: 'owner' } }],
    },
  ],
  branches: [
    {
      id: 'br-1',
      name: 'Indiranagar Flagship',
      code: 'BLR-01',
      branchType: 'standard',
      status: 'active',
    },
  ],
  _count: { branches: 1, users: 4 },
  stats: {
    totalBranches: 1,
    totalUsers: 4,
    totalStaff: 3,
    totalCustomers: 120,
    totalAppointments: 48,
  },
};

const activeClients: QueryClient[] = [];

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false, gcTime: 0 } },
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

describe('Super Admin (SaaS Owner) Organisation Module Parity', () => {
  jest.setTimeout(15000);

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = {};
    jest.spyOn(apiClient, 'get').mockResolvedValue([]);
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('renders role-scoped StaffHomeScreen & StaffMoreScreen for Super Admin, Owner, and Branch Manager', async () => {
    jest.spyOn(superAdminOrganisationApi, 'list').mockResolvedValue({
      data: [sampleOrganisation],
      meta: { total: 1, page: 1, limit: 5, totalPages: 1 },
    });
    jest
      .spyOn(superAdminOrganisationApi, 'getMarketplaceSetting')
      .mockResolvedValue({ marketplaceEnabled: true });

    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: superAdminUser });
    });

    await renderWithProviders(<StaffHomeScreen />);
    await waitFor(() => {
      expect(screen.getAllByText('SaaS Platform Dashboard').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Organisations: 1')).toBeTruthy();
      expect(screen.getByText('Marketplace: Active')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('sa-open-organisations-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/organisations');

    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-sa-organisations-button')).toBeTruthy();
    expect(screen.getByTestId('staff-more-logout-button')).toBeTruthy();

    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
    });
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('owner-my-organisation-button')).toBeTruthy();
    expect(screen.queryByTestId('sa-open-organisations-button')).toBeNull();

    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: managerUser });
    });
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.queryByTestId('owner-my-organisation-button')).toBeNull();
    expect(screen.queryByTestId('sa-open-organisations-button')).toBeNull();
  });

  it('blocks non-Super-Admin roles (even Owners with organizations.view) via RoutePermissionGate', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
    });

    await renderWithProviders(
      <RoutePermissionGate
        policy={{
          allowedRoles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
          requiredPermission: 'organizations.view',
        }}
      >
        <OrganisationListScreen />
      </RoutePermissionGate>,
    );

    expect(screen.getByText('Permission Required')).toBeTruthy();
    expect(screen.queryByTestId('organisations-list')).toBeNull();
  });

  it('loads OrganisationListScreen, toggles Central Marketplace with audit reason, and triggers status change', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: superAdminUser });
    });

    jest.spyOn(superAdminOrganisationApi, 'list').mockResolvedValue({
      data: [sampleOrganisation],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    jest
      .spyOn(superAdminOrganisationApi, 'getMarketplaceSetting')
      .mockResolvedValue({ marketplaceEnabled: true });
    const toggleSpy = jest
      .spyOn(superAdminOrganisationApi, 'updateMarketplaceSetting')
      .mockResolvedValue({
        marketplaceEnabled: false,
        message: 'Central marketplace disabled.',
      });
    const statusSpy = jest
      .spyOn(superAdminOrganisationApi, 'updateStatus')
      .mockResolvedValue({
        message: 'Organisation suspended successfully.',
        organisation: { ...sampleOrganisation, status: 'suspended' },
      });

    await renderWithProviders(<OrganisationListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('organisation-card-GLAM01')).toBeTruthy();
      expect(screen.getByText('Marketplace Active')).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('marketplace-global-switch'), 'valueChange', false);
    await waitFor(() => {
      expect(screen.getByTestId('marketplace-toggle-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('marketplace-confirm-button'));
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith(false, '');
    });

    await fireEvent.press(screen.getByText('Suspend'));
    await waitFor(() => {
      expect(screen.getByTestId('status-change-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('confirm-status-change-button'));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(ORG_ID, 'suspended');
    });
  });

  it('validates and submits CreateOrganisationScreen to POST /super-admin/organisations', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: superAdminUser });
    });

    const createSpy = jest.spyOn(superAdminOrganisationApi, 'create').mockResolvedValue({
      message: 'Organisation created successfully.',
      organisation: sampleOrganisation,
    });

    await renderWithProviders(<CreateOrganisationScreen />);

    await fireEvent.press(screen.getByTestId('operating-mode-CENTRAL_MARKETPLACE'));
    await fireEvent.changeText(screen.getByTestId('org-form-name-input'), 'Aura Beauty Studio');
    await fireEvent.changeText(screen.getByTestId('org-form-code-input'), 'aura01');
    await fireEvent.changeText(screen.getByTestId('org-form-email-input'), 'contact@aura.in');
    await fireEvent.changeText(screen.getByTestId('org-form-phone-input'), '+919988776655');
    await fireEvent.changeText(screen.getByTestId('org-form-owner-name-input'), 'Neha Verma');
    await fireEvent.changeText(screen.getByTestId('org-form-owner-email-input'), 'neha@aura.in');

    await fireEvent.press(screen.getByTestId('org-form-submit-button'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(createSpy.mock.calls[0]?.[0]).toMatchObject({
        name: 'Aura Beauty Studio',
        code: 'AURA01',
        operatingMode: 'CENTRAL_MARKETPLACE',
        ownerName: 'Neha Verma',
        ownerEmail: 'neha@aura.in',
        ownerPassword: 'Owner@123',
      });
      expect(mockReplace).toHaveBeenCalledWith('/(staff)/organisations');
    });
  });

  it('renders OrganisationDetailsScreen tabs (Overview, Branches, Users) and routes to Setup Wizard', async () => {
    mockRouteParams = { id: ORG_ID };
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: superAdminUser });
    });

    jest.spyOn(superAdminOrganisationApi, 'getById').mockResolvedValue(sampleOrganisation);

    await renderWithProviders(<OrganisationDetailsScreen />);

    await waitFor(() => {
      expect(screen.getAllByText('Glamour Salon & Spa').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Pro Plan')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Branches'));
    expect(screen.getByText('Indiranagar Flagship')).toBeTruthy();

    await fireEvent.press(screen.getByText('Users'));
    expect(screen.getByText('Olivia Owner')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('org-details-setup-button'));
    expect(mockPush).toHaveBeenCalledWith(
      `/(onboarding)/business?mode=edit&organizationId=${ORG_ID}`,
    );
  });
});
