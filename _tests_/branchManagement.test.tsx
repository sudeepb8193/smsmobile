import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { runtimeConfig } from '@/config';
import { apiClient } from '@/lib/api/client';
import { resolveImageSource, uploadMedia } from '@/lib/media/mediaService';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { RoutePermissionGate } from '@/features/auth';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff';
import {
  BranchCreateScreen,
  BranchDeleteModal,
  BranchDetailsScreen,
  BranchListScreen,
  CopySettingsModal,
  branchApi,
  type BranchItem,
} from '@/features/branches';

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
const BRANCH_1_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_2_ID = '22222222-2222-4222-8222-222222222222';

const ownerUser: AuthenticatedUser = {
  id: 'owner-1',
  displayName: 'Olivia Owner',
  email: 'owner@salon.in',
  organizationId: ORG_ID,
  organizationName: 'Glamour Salon & Spa',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Glamour Salon & Spa', status: 'active' },
  status: 'active',
  role: 'Owner',
  roleSlug: 'owner',
  roles: ['owner'],
  permissions: ['branches.view', 'branches.create', 'branches.edit', 'branches.delete'],
  effectivePermissions: [],
};

const managerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'mgr-1',
  displayName: 'Maya Manager',
  email: 'mgr@salon.in',
  role: 'Branch Manager',
  roleSlug: 'branch-manager',
  roles: ['branch-manager'],
  permissions: ['branches.view', 'branches.edit'],
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'fd-1',
  displayName: 'Riya Front Desk',
  email: 'frontdesk@salon.in',
  role: 'Front Desk',
  roleSlug: 'front-desk',
  roles: ['front-desk'],
  permissions: ['branches.view', 'appointments.view'],
};

const stylistUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'sty-1',
  displayName: 'Sam Stylist',
  email: 'stylist@salon.in',
  role: 'Service Staff',
  roleSlug: 'service-staff',
  roles: ['service-staff'],
  permissions: ['appointments.view'],
};

const branch1: BranchItem = {
  id: BRANCH_1_ID,
  organizationId: ORG_ID,
  name: 'Indiranagar Flagship',
  code: 'BLR-01',
  branchType: 'flagship',
  status: 'active',
  launchedAt: '2026-01-15T00:00:00.000Z',
  createdAt: '2026-01-10T00:00:00.000Z',
  branchAddress: {
    addressLine1: '100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    countryCode: 'IN',
  },
  branchContact: {
    phoneCountryCode: '+91',
    phoneNumber: '9876543210',
    email: 'indiranagar@salon.in',
  },
  businessHours: [
    { dayOfWeek: 1, isOpen: true, openTime: '09:00', closeTime: '20:00' },
  ],
  branchManagerAssignments: [
    {
      assignmentType: 'primary',
      staff: { id: 'st-1', fullName: 'Maya Manager', employeeCode: 'EMP001' },
    },
  ],
  _count: { staff: 8, customers: 120, resources: 6 },
};

const branch2: BranchItem = {
  id: BRANCH_2_ID,
  organizationId: ORG_ID,
  name: 'Koramangala Studio',
  code: 'BLR-02',
  branchType: 'standard',
  status: 'draft',
  createdAt: '2026-02-01T00:00:00.000Z',
  branchAddress: { city: 'Bengaluru', state: 'Karnataka' },
  _count: { staff: 3, customers: 0, resources: 2 },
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

describe('Module 02 Branch Management (Web Parity + RBAC)', () => {
  jest.setTimeout(20000);

  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = {};
    jest.spyOn(apiClient, 'get').mockResolvedValue({ data: [branch1, branch2], meta: { total: 2, page: 1, limit: 25, totalPages: 1 } });
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces web-equivalent role visibility and RoutePermissionGate rules', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon & Spa' },
        selectedBranch: { id: BRANCH_1_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
        availableBranches: [
          { id: BRANCH_1_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
          { id: BRANCH_2_ID, name: 'Koramangala Studio', code: 'BLR-02' },
        ],
      });
    });

    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-branches-button')).toBeTruthy();
    expect(screen.getByTestId('owner-branch-switcher-button')).toBeTruthy();

    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-branches-button')).toBeTruthy();
    expect(screen.getByTestId('more-branch-switcher-button')).toBeTruthy();

    // Branch Manager: can view/edit branches, cannot create branches, no Owner Branch Switcher
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: managerUser });
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-branches-button')).toBeTruthy();
    expect(screen.queryByTestId('more-branch-switcher-button')).toBeNull();

    await renderWithProviders(
      <RoutePermissionGate
        policy={{
          allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER],
          requiredPermission: 'branches.create',
        }}
      >
        <BranchCreateScreen />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();

    // Front Desk: can view branches list, blocked from edit route
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: frontDeskUser });
    });
    await renderWithProviders(
      <RoutePermissionGate
        policy={{
          allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER, OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER],
          requiredPermission: 'branches.edit',
        }}
      >
        <BranchCreateScreen />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();

    // Service Staff: Branch Management hidden and route blocked
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: stylistUser });
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-branches-button')).toBeNull();
  });

  it('infinitely paginates BranchListScreen across pages', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon & Spa' },
        selectedBranch: { id: BRANCH_1_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
      });
    });

    const listSpy = jest.spyOn(branchApi, 'list').mockImplementation(async (filters) => {
      if ((filters?.page ?? 1) === 1) {
        return {
          data: [branch1],
          meta: { page: 1, limit: 1, total: 2, totalPages: 2 },
        };
      }
      return {
        data: [branch2],
        meta: { page: 2, limit: 1, total: 2, totalPages: 2 },
      };
    });

    await renderWithProviders(<BranchListScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('branch-card-BLR-01')).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('branches-list'), 'endReached');

    await waitFor(() => {
      expect(screen.getByTestId('branch-card-BLR-02')).toBeTruthy();
      expect(screen.getByTestId('infinite-list-end')).toBeTruthy();
    });

    expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }));
    expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it('checks branch code availability with suggestion chip and submits Create Branch', async () => {
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon & Spa' },
        availableBranches: [{ id: BRANCH_1_ID, name: 'Indiranagar Flagship', code: 'BLR-01' }],
      });
    });

    const checkSpy = jest.spyOn(branchApi, 'checkCode').mockImplementation(async (rawCode) => {
      if (rawCode.trim().toUpperCase() === 'BLR-01') {
        return {
          available: false,
          code: 'BLR-01',
          suggestedCode: 'BLR-02',
        };
      }
      return {
        available: true,
        code: rawCode.trim().toUpperCase(),
        suggestedCode: null,
      };
    });
    const createSpy = jest.spyOn(branchApi, 'create').mockResolvedValue({
      ...branch2,
      code: 'BLR-02',
      name: 'Koramangala Studio',
      status: 'active',
    });

    await renderWithProviders(<BranchCreateScreen />);

    await fireEvent.changeText(
      screen.getByTestId('branch-form-name-input'),
      'Koramangala Studio',
    );
    await fireEvent.changeText(screen.getByTestId('branch-form-code-input'), 'BLR-01');

    await waitFor(() => {
      expect(checkSpy).toHaveBeenCalledWith('BLR-01', undefined);
      expect(screen.getByTestId('branch-use-suggested-code-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('branch-use-suggested-code-button'));
    await fireEvent.press(screen.getByTestId('branch-type-flagship'));
    await fireEvent.press(screen.getByTestId('branch-form-submit-button'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(createSpy.mock.calls[0]?.[0]).toMatchObject({
        name: 'Koramangala Studio',
        code: 'BLR-02',
        branchType: 'flagship',
        status: 'active',
      });
      expect(mockReplace).toHaveBeenCalledWith('/(staff)/branches');
    });
  });

  it('renders BranchDetailsScreen and supports CopySettingsModal preview/apply and BranchDeleteModal blockers', async () => {
    mockRouteParams = { id: BRANCH_1_ID };
    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon & Spa' },
        availableBranches: [
          { id: BRANCH_1_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
          { id: BRANCH_2_ID, name: 'Koramangala Studio', code: 'BLR-02' },
        ],
      });
    });

    jest.spyOn(branchApi, 'getById').mockResolvedValue(branch1);

    await renderWithProviders(<BranchDetailsScreen />);

    await waitFor(() => {
      expect(screen.getAllByText('Indiranagar Flagship').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Maya Manager')).toBeTruthy();
      expect(screen.getByText('Monday')).toBeTruthy();
    });

    // CopySettingsModal preview + apply
    const copySpy = jest
      .spyOn(branchApi, 'copySettings')
      .mockResolvedValueOnce({
        preview: true,
        sourceBranch: { id: BRANCH_2_ID, name: 'Koramangala Studio', code: 'BLR-02' },
        settingsToCopy: {
          hasSettings: true,
          businessHoursDaysCount: 6,
          settingsSummary: { onlineBookingEnabled: true, walkinQueueEnabled: true },
        },
      })
      .mockResolvedValueOnce({ message: 'Copied' });

    const onSuccessCopy = jest.fn();
    await renderWithProviders(
      <CopySettingsModal
        visible
        targetBranch={branch1}
        onClose={jest.fn()}
        onSuccess={onSuccessCopy}
      />,
    );

    await fireEvent.press(screen.getByTestId('copy-source-branch-select'));
    await fireEvent.press(screen.getByText('Koramangala Studio (BLR-02)'));

    await waitFor(() => {
      expect(screen.getByTestId('copy-settings-preview')).toBeTruthy();
      expect(screen.getByText('6 days configured')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('confirm-copy-settings-button'));
    await waitFor(() => {
      expect(copySpy).toHaveBeenCalledWith(BRANCH_1_ID, {
        sourceBranchId: BRANCH_2_ID,
        previewOnly: false,
        copyHours: true,
        copySettings: true,
      });
      expect(onSuccessCopy).toHaveBeenCalledTimes(1);
    });

    // BranchDeleteModal blocked -> Temporarily Close, and unblocked -> Confirm Delete
    jest.spyOn(branchApi, 'getBlockers').mockResolvedValueOnce({
      branchId: BRANCH_1_ID,
      branchName: branch1.name,
      branchCode: branch1.code,
      status: 'active',
      canDelete: false,
      totalDependencies: 8,
      blockers: {
        homeStaffCount: 5,
        assignedStaffCount: 3,
        customerCount: 120,
        resourceCount: 6,
        packageCount: 0,
      },
      recommendedAction: 'permanently_closed',
    });
    const updateSpy = jest.spyOn(branchApi, 'update').mockResolvedValue({
      ...branch1,
      status: 'temporarily_closed',
    });

    await renderWithProviders(
      <BranchDeleteModal visible branch={branch1} onClose={jest.fn()} onSuccess={jest.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('Deletion Blocked by Retention & Dependency Policy')).toBeTruthy();
      expect(screen.getByTestId('branch-temp-close-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('branch-temp-close-button'));
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(BRANCH_1_ID, { status: 'temporarily_closed' });
    });

    jest.spyOn(branchApi, 'getBlockers').mockResolvedValueOnce({
      branchId: BRANCH_2_ID,
      branchName: branch2.name,
      branchCode: branch2.code,
      status: 'draft',
      canDelete: true,
      totalDependencies: 0,
      blockers: {
        homeStaffCount: 0,
        assignedStaffCount: 0,
        customerCount: 0,
        resourceCount: 0,
        packageCount: 0,
      },
      recommendedAction: 'delete',
    });
    const deleteSpy = jest.spyOn(branchApi, 'remove').mockResolvedValue({ message: 'Deleted' });

    await renderWithProviders(
      <BranchDeleteModal visible branch={branch2} onClose={jest.fn()} onSuccess={jest.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('confirm-delete-branch-button')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('confirm-delete-branch-button'));
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(BRANCH_2_ID);
    });
  });

  it('preserves backend Picsum URLs on upload, resolves protected storage URLs, and supports dev Shuffle Random Photo', async () => {
    const postSpy = jest.spyOn(apiClient, 'post').mockResolvedValue({
      key: 'branches/demo.jpg',
      url: 'https://picsum.photos/seed/demo-seed/1200/800',
      fileUrl: 'https://picsum.photos/seed/demo-seed/1200/800',
    });

    const uploaded = await uploadMedia(
      { uri: 'file:///tmp/photo.jpg', name: 'photo.jpg', type: 'image/jpeg' },
      'branches',
    );
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(uploaded.url).toBe('https://picsum.photos/seed/demo-seed/1200/800');

    const storageSource = resolveImageSource(
      'http://localhost:3000/sms/storage/file?key=branches%2Fdemo.jpg',
      'jwt-token-123',
    );
    expect(storageSource?.uri).toBe(
      `${runtimeConfig.apiUrl}/storage/file?key=branches%2Fdemo.jpg`,
    );
    expect(storageSource?.headers?.Authorization).toBe('Bearer jwt-token-123');

    const relativeSource = resolveImageSource('/sms/storage/file?key=branches%2Fdemo.jpg');
    expect(relativeSource?.uri).toBe(
      `${runtimeConfig.apiUrl}/storage/file?key=branches%2Fdemo.jpg`,
    );

    await act(async () => {
      useAuthStore.setState({ status: 'AUTHENTICATED', user: ownerUser });
      useBranchStore.setState({
        selectedOrganization: { id: ORG_ID, name: 'Glamour Salon & Spa' },
      });
    });
    jest.spyOn(branchApi, 'checkCode').mockResolvedValue({
      available: true,
      code: 'BLR-99',
      suggestedCode: null,
    });
    const createSpy = jest.spyOn(branchApi, 'create').mockResolvedValue({
      ...branch1,
      code: 'BLR-99',
    });

    await renderWithProviders(<BranchCreateScreen />);
    await fireEvent.changeText(screen.getByTestId('branch-form-name-input'), 'Whitefield Spa');
    await fireEvent.changeText(screen.getByTestId('branch-form-code-input'), 'BLR-99');
    await fireEvent.press(screen.getByTestId('branch-shuffle-cover-button'));
    await fireEvent.press(screen.getByTestId('branch-form-submit-button'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          coverImageUrl: expect.stringContaining('https://picsum.photos/seed/'),
        }),
      );
    });
  });
});
