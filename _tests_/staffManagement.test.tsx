import type { ReactNode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { apiClient } from '@/lib/api/client';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { RoutePermissionGate } from '@/features/auth';
import { branchApi } from '@/features/branches';
import { userApi } from '@/features/user';
import {
  StaffCreateScreen,
  StaffDetailsScreen,
  StaffDirectoryScreen,
  StaffHomeScreen,
  StaffMoreScreen,
  StaffSelfProfileScreen,
  staffApi,
  type StaffRecord,
} from '@/features/staff';
import {
  StaffDesignationDirectoryScreen,
  StaffDesignationWorkspaceScreen,
  staffDesignationApi,
} from '@/features/staff-designation';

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

const ORG_ID = 'org-salon-1';
const BRANCH_MAIN = 'branch-main-1';
const BRANCH_WEST = 'branch-west-2';
const STAFF_1 = 'staff-ava-1';
const USER_AVA = 'user-ava-1';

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
    'staff.view',
    'staff.create',
    'staff.update',
    'staff.manage',
    'staff.delete',
    'staff.manage_status',
    'staff.link_user',
    'staff.terminate',
    'staff_contact.view',
    'staff_contact.create',
    'staff_contact.update',
    'staff_contact.manage',
    'staff_contact.reveal_sensitive',
    'staff_emergency.view',
    'staff_emergency.create',
    'staff_emergency.update',
    'staff_emergency.delete',
    'staff_employment.view',
    'staff_employment.create',
    'staff_qualification.view',
    'staff_qualification.create',
    'staff_qualification.delete',
    'staff_document.view',
    'staff_document.create',
    'staff_document.delete',
    'staff_branch.view',
    'staff_branch.create',
    'staff_branch.update',
    'staff_branch.delete',
    'staff_branch.transfer',
    'staff_designation.view',
    'branches.view',
    'users.view',
  ],
  effectivePermissions: [],
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'fd-1',
  displayName: 'Fiona FrontDesk',
  email: 'frontdesk@salon.in',
  role: 'Front Desk',
  roleSlug: 'front-desk',
  roles: ['front-desk'],
  permissions: ['staff.view', 'staff_contact.view', 'branches.view'],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: USER_AVA,
  displayName: 'Ava Stylist',
  email: 'ava@salon.in',
  role: 'Service Staff',
  roleSlug: 'service-staff',
  roles: ['service-staff'],
  permissions: ['staff.view', 'staff_service.view'],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'cust-1',
  displayName: 'Cara Customer',
  email: 'customer@example.com',
  role: 'Customer',
  roleSlug: 'customer',
  roles: ['customer'],
  permissions: [],
};

const mockStaffRecord: StaffRecord = {
  id: STAFF_1,
  organizationId: ORG_ID,
  homeBranchId: BRANCH_MAIN,
  userId: null,
  employeeCode: 'EMP-0001',
  fullName: 'Ava Stylist',
  dateOfBirth: '1995-04-12',
  gender: 'female',
  profilePhotoUrl: null,
  employmentStatus: 'active',
  currentDesignation: 'Senior Stylist',
  currentDepartment: 'Hair Studio',
  hasMissingEmergencyContact: true,
  createdAt: '2024-01-15T00:00:00.000Z',
  homeBranch: {
    id: BRANCH_MAIN,
    name: 'Main Studio',
    code: 'MAIN',
  },
  user: null,
  contacts: {
    id: 'contact-1',
    personalPhone: '+91 9876543210',
    personalEmail: 'ava.personal@example.com',
    addressLine1: '42 MG Road',
    city: 'Bengaluru',
    state: 'KA',
    postalCode: '560001',
    countryCode: 'IN',
    bloodGroup: 'O+',
    maritalStatus: 'single',
    hasNationalId: true,
    nationalIdNumberMasked: 'XXXX-XXXX-8910',
  },
  currentEmployment: {
    designation: 'Senior Stylist',
    department: 'Hair Studio',
    employmentType: 'full_time',
    joiningDate: '2024-01-15',
  },
  emergencyContacts: [],
  employmentHistory: [
    {
      id: 'emp-1',
      changeReason: 'joining',
      designation: 'Senior Stylist',
      department: 'Hair Studio',
      employmentType: 'full_time',
      joiningDate: '2024-01-15',
      effectiveFrom: '2024-01-15',
    },
  ],
  qualifications: [],
  documents: [],
  branchAssignments: [
    {
      id: 'ba-1',
      branchId: BRANCH_MAIN,
      assignmentType: 'home',
      effectiveFrom: '2024-01-15',
      branch: { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN' },
    },
  ],
};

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

function seedAuth(user: AuthenticatedUser) {
  useAuthStore.setState({
    status: 'AUTHENTICATED',
    user,
    requiresOnboarding: false,
    authError: null,
  });
  useBranchStore.setState({
    availableOrganizations: [
      { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
    ],
    selectedOrganization: { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
    availableBranches: [
      { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN', status: 'active' },
      { id: BRANCH_WEST, name: 'West End', code: 'WEST', status: 'active' },
    ],
    selectedBranch: {
      id: BRANCH_MAIN,
      name: 'Main Studio',
      code: 'MAIN',
      status: 'active',
    },
  });
}

describe('Module 05 — Staff / Employee Management Parity', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await act(async () => {
      seedAuth(ownerUser);
    });

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      data: [
        {
          id: BRANCH_MAIN,
          organizationId: ORG_ID,
          name: 'Main Studio',
          code: 'MAIN',
          status: 'active',
        },
        {
          id: BRANCH_WEST,
          organizationId: ORG_ID,
          name: 'West End',
          code: 'WEST',
          status: 'active',
        },
      ],
      meta: { total: 2, page: 1, limit: 25, totalPages: 1 },
    } as never);

    jest.spyOn(branchApi, 'list').mockResolvedValue({
      data: [
        {
          id: BRANCH_MAIN,
          organizationId: ORG_ID,
          name: 'Main Studio',
          code: 'MAIN',
          status: 'active',
        } as never,
        {
          id: BRANCH_WEST,
          organizationId: ORG_ID,
          name: 'West End',
          code: 'WEST',
          status: 'active',
        } as never,
      ],
      meta: { total: 2, page: 1, limit: 50, totalPages: 1 },
    });

    jest.spyOn(staffApi, 'fetchStaffList').mockResolvedValue({
      items: [mockStaffRecord],
      total: 1,
      totalPages: 1,
    });
    jest.spyOn(staffApi, 'fetchStaffById').mockResolvedValue(mockStaffRecord);
    jest.spyOn(staffApi, 'fetchMyProfile').mockResolvedValue(mockStaffRecord);
    jest.spyOn(staffApi, 'suggestEmployeeCode').mockResolvedValue({
      employeeCode: 'EMP-0002',
    });
    jest.spyOn(staffApi, 'createStaff').mockResolvedValue({
      ...mockStaffRecord,
      id: 'staff-new-1',
      fullName: 'Noah Stylist',
      employeeCode: 'EMP-0002',
    });
    jest.spyOn(staffApi, 'updateStaffStatus').mockResolvedValue({
      ...mockStaffRecord,
      employmentStatus: 'on_leave',
    });
    jest.spyOn(staffApi, 'revealNationalId').mockResolvedValue({
      nationalIdNumber: 'IND-9988-7766',
    });
    jest.spyOn(staffApi, 'deleteStaff').mockResolvedValue(undefined);
    jest.spyOn(staffApi, 'updateMyProfile').mockResolvedValue({
      ...mockStaffRecord,
      fullName: 'Ava Updated',
    });

    jest.spyOn(userApi, 'getUsers').mockResolvedValue({
      items: [
        {
          id: 'u-9',
          displayName: 'Noah User',
          email: 'noah@salon.in',
          status: 'active',
        } as never,
      ],
      total: 1,
      totalPages: 1,
    });

    jest.spyOn(staffDesignationApi, 'fetchStaffList').mockResolvedValue({
      items: [
        {
          id: STAFF_1,
          organizationId: ORG_ID,
          employeeCode: 'EMP-0001',
          fullName: 'Ava Stylist',
          employmentStatus: 'active',
          homeBranchId: BRANCH_MAIN,
          homeBranch: { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN' },
        },
      ],
      total: 1,
      totalPages: 1,
    });
    jest.spyOn(staffDesignationApi, 'fetchStaffById').mockResolvedValue({
      id: STAFF_1,
      organizationId: ORG_ID,
      employeeCode: 'EMP-0001',
      fullName: 'Ava Stylist',
      employmentStatus: 'active',
      homeBranchId: BRANCH_MAIN,
      homeBranch: { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN' },
    });
    jest
      .spyOn(staffDesignationApi, 'fetchDesignations')
      .mockResolvedValue({ staffId: STAFF_1, designations: [], primaryDesignation: null });
    jest
      .spyOn(staffDesignationApi, 'fetchSkills')
      .mockResolvedValue({
        staffId: STAFF_1,
        skills: [],
        totalSkills: 0,
        verifiedCount: 0,
      });
    jest
      .spyOn(staffDesignationApi, 'fetchAssignedServices')
      .mockResolvedValue({
        staffId: STAFF_1,
        assignments: [],
        totalAssigned: 0,
        activeCount: 0,
      });
    jest
      .spyOn(staffDesignationApi, 'fetchAvailableCatalogServices')
      .mockResolvedValue({ items: [], total: 0, totalPages: 1 });
    jest
      .spyOn(staffDesignationApi, 'fetchBranchAvailability')
      .mockResolvedValue({ staffId: STAFF_1, assignedBranches: [], matrix: [] });
    jest
      .spyOn(staffDesignationApi, 'fetchCommissionConfig')
      .mockResolvedValue({
        staffId: STAFF_1,
        isCommissionEligible: true,
        overrides: [],
        resolvedServices: [],
      });
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('shows Staff Management and hides extra Add Employee / Designations shortcuts on Owner Home', async () => {
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-employees-button')).toBeTruthy();
    expect(screen.queryByTestId('staff-home-add-employee-button')).toBeNull();
    expect(screen.queryByTestId('staff-home-designations-button')).toBeNull();

    await fireEvent.press(screen.getByTestId('staff-home-employees-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/employees');
  });

  it('shows Staff Management and hides extra Add Employee / Designations shortcuts on More screen', async () => {
    await act(async () => {
      seedAuth(frontDeskUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(
      within(screen.getByTestId('staff-more-header')).getByTestId(
        'staff-more-logout-button',
      ),
    ).toBeTruthy();
    expect(screen.getByTestId('more-employees-button')).toBeTruthy();
    expect(screen.queryByTestId('more-add-employee-button')).toBeNull();
    expect(screen.queryByTestId('more-designations-button')).toBeNull();
  });

  it('shows My Staff Profile and hides Add Employee for Service Staff on More screen', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-my-profile-button')).toBeTruthy();
    expect(screen.queryByTestId('more-add-employee-button')).toBeNull();
  });

  it('blocks Customer from Add Employee route gate', async () => {
    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(
      <RoutePermissionGate
        title="Add Employee"
        policy={{
          allowedRoles: [
            OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
            OFFICIAL_ROLE_SLUGS.OWNER,
            OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          ],
          requiredPermission: 'staff.create',
        }}
      >
        <StaffCreateScreen />
      </RoutePermissionGate>,
    );
    expect(screen.queryByTestId('staff-create-submit-btn')).toBeNull();
  });

  it('renders Add Employee shortcut on StaffDesignationDirectoryScreen when permitted', async () => {
    await renderWithProviders(<StaffDesignationDirectoryScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('staff-des-add-employee-btn')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('staff-des-add-employee-btn'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/employees/create');
  });

  it('links StaffDesignationWorkspaceScreen back to Employee HR Details', async () => {
    await renderWithProviders(<StaffDesignationWorkspaceScreen staffId={STAFF_1} />);
    await waitFor(() => {
      expect(screen.getByTestId('staff-workspace-hr-details-btn')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('staff-workspace-hr-details-btn'));
    expect(mockPush).toHaveBeenCalledWith(`/(staff)/employees/${STAFF_1}`);
  });

  it('renders StaffDirectoryScreen, navigates to Add Employee, filters by status, and changes staff status', async () => {
    await renderWithProviders(<StaffDirectoryScreen />);

    await waitFor(() => {
      expect(screen.getByTestId(`staff-card-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('add-employee-btn'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/employees/create');

    await fireEvent.press(screen.getByTestId('staff-dir-status-on_leave'));
    await waitFor(() => {
      expect(staffApi.fetchStaffList).toHaveBeenCalledWith(
        expect.objectContaining({
          organizationId: ORG_ID,
          employmentStatus: 'on_leave',
        }),
      );
      expect(screen.getByTestId(`staff-card-menu-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId(`staff-card-menu-${STAFF_1}`));
    await waitFor(() => {
      expect(screen.getByText('Change Status')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Change Status'));

    await waitFor(() => {
      expect(screen.getByTestId('staff-status-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('staff-status-submit-btn'));

    await waitFor(() => {
      expect(staffApi.updateStaffStatus).toHaveBeenCalledWith(
        STAFF_1,
        'active',
        undefined,
        ORG_ID,
      );
    });
  });

  it('validates, auto-generates employee code, and submits StaffCreateScreen', async () => {
    await renderWithProviders(<StaffCreateScreen />);

    await waitFor(() => {
      expect(screen.getByText(/Main Studio/i)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('staff-create-submit-btn'));
    await waitFor(() => {
      expect(screen.getByText('Full name is required')).toBeTruthy();
    });
    expect(staffApi.createStaff).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('staff-suggest-code-btn'));
    await waitFor(() => {
      expect(screen.getByDisplayValue('EMP-0002')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('staff-create-fullname-input'),
      'Noah Stylist',
    );
    await fireEvent.press(screen.getByTestId('staff-create-submit-btn'));

    await waitFor(
      () => {
        expect(staffApi.createStaff).toHaveBeenCalledWith(
          expect.objectContaining({
            fullName: 'Noah Stylist',
            employeeCode: 'EMP-0002',
            homeBranchId: BRANCH_MAIN,
          }),
          ORG_ID,
        );
      },
      { timeout: 3000 },
    );
  });

  it('renders StaffDetailsScreen 6 tabs + all 6 Overview summary cards, reveals National ID, and opens Designations', async () => {
    await renderWithProviders(<StaffDetailsScreen staffId={STAFF_1} />);

    await waitFor(
      () => {
        expect(screen.getByTestId('staff-details-name')).toBeTruthy();
      },
      { timeout: 3000 },
    );

    expect(screen.getByTestId('overview-login-account-card')).toBeTruthy();
    expect(screen.getByTestId('overview-skills-summary-card')).toBeTruthy();
    expect(screen.getByTestId('overview-documents-summary-card')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('staff-details-designations-btn'));
    expect(mockPush).toHaveBeenCalledWith(`/(staff)/designations/${STAFF_1}`);

    await fireEvent.press(screen.getByText('Contact & Emergency'));
    await waitFor(() => {
      expect(screen.getByText('XXXX-XXXX-8910')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('reveal-national-id-btn'));
    await waitFor(() => {
      expect(staffApi.revealNationalId).toHaveBeenCalledWith(STAFF_1, ORG_ID);
      expect(screen.getByText('IND-9988-7766')).toBeTruthy();
    });
  });

  it('renders StaffSelfProfileScreen and updates personal profile', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffSelfProfileScreen />);

    await waitFor(
      () => {
        expect(screen.getByTestId('staff-self-hero')).toBeTruthy();
      },
      { timeout: 3000 },
    );

    await fireEvent.press(screen.getByTestId('edit-self-profile-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('self-profile-fullname-input')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('self-profile-fullname-input'),
      'Ava Updated',
    );
    await fireEvent.press(screen.getByTestId('save-self-profile-btn'));

    await waitFor(() => {
      expect(staffApi.updateMyProfile).toHaveBeenCalledWith(
        expect.objectContaining({ fullName: 'Ava Updated' }),
        ORG_ID,
      );
    });
  });
});
