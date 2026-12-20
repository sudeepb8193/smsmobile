import type { ReactNode } from 'react';
import { Share } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { AuthenticatedUser } from '@/types';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { RoutePermissionGate } from '@/features/auth';
import { branchApi } from '@/features/branches';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff';
import {
  StaffDesignationDirectoryScreen,
  StaffDesignationWorkspaceScreen,
  StaffMyServicesScreen,
  staffDesignationApi,
  type StaffMasterProfile,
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

const ORG_ID = 'cae05383-7b0c-428c-9652-ff509221aba8';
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
    'branches.view',
    'staff_designation.view',
    'staff_designation.create',
    'staff_designation.update',
    'staff_designation.delete',
    'staff_skill_rating.view',
    'staff_skill_rating.create',
    'staff_skill_rating.update',
    'staff_skill_rating.delete',
    'staff_skill_rating.approve',
    'staff_skill_rating.reject',
    'staff_service.view',
    'staff_service.create',
    'staff_service.manage',
    'staff_service.update',
    'staff_service.delete',
    'staff_service_branch.view',
    'staff_service_branch.create',
    'staff_service_branch.delete',
    'staff_commission.view',
    'staff_commission.manage',
    'staff_commission.create',
    'staff_commission.update',
    'staff_commission.delete',
    'staff_commission.export',
  ],
  effectivePermissions: [],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: USER_AVA,
  displayName: 'Ava Stylist',
  email: 'ava@salon.in',
  role: 'Service Staff',
  roleSlug: 'service-staff',
  roles: ['service-staff'],
  permissions: [
    'staff.view',
    'staff_designation.view',
    'staff_skill_rating.view',
    'staff_skill_rating.create',
    'staff_skill_rating.approve',
    'staff_service.view',
  ],
};

const frontDeskNoAccess: AuthenticatedUser = {
  ...ownerUser,
  id: 'fd-1',
  displayName: 'Fiona FrontDesk',
  email: 'fiona@salon.in',
  role: 'Front Desk',
  roleSlug: 'front-desk',
  roles: ['front-desk'],
  permissions: ['appointments.view'],
};

const avaStaffProfile: StaffMasterProfile = {
  id: STAFF_1,
  organizationId: ORG_ID,
  employeeCode: 'EMP001',
  fullName: 'Ava Stylist',
  profilePhotoUrl: null,
  employmentStatus: 'active',
  homeBranchId: BRANCH_MAIN,
  userId: USER_AVA,
  homeBranch: { id: BRANCH_MAIN, name: 'Main Flagship', code: 'MAIN', status: 'active' },
  currentEmployment: { designation: 'Senior Stylist', department: 'Hair' },
};

const activeClients: QueryClient[] = [];

function renderWithProviders(node: ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  activeClients.push(client);
  return render(
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <SmsThemeProvider>{node}</SmsThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe('Staff Designation & Services Module (Web Parity + RBAC)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      status: 'AUTHENTICATED',
      user: ownerUser,
      requiresOnboarding: false,
      authError: null,
    });
    useBranchStore.setState({
      availableOrganizations: [
        { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
      ],
      selectedOrganization: { id: ORG_ID, name: 'Glamour Salon', status: 'active' },
      availableBranches: [
        { id: BRANCH_MAIN, name: 'Main Flagship', code: 'MAIN', status: 'active' },
        { id: BRANCH_WEST, name: 'West End', code: 'WEST', status: 'active' },
      ],
      selectedBranch: { id: BRANCH_MAIN, name: 'Main Flagship', code: 'MAIN', status: 'active' },
    });

    jest.spyOn(branchApi, 'list').mockResolvedValue({
      data: [
        { id: BRANCH_MAIN, name: 'Main Flagship', code: 'MAIN', organizationId: ORG_ID, status: 'active' } as never,
        { id: BRANCH_WEST, name: 'West End', code: 'WEST', organizationId: ORG_ID, status: 'active' } as never,
      ],
      meta: { total: 2, page: 1, limit: 25, totalPages: 1 },
    });

    jest.spyOn(staffDesignationApi, 'fetchStaffList').mockResolvedValue({
      items: [avaStaffProfile],
      total: 1,
      totalPages: 1,
    });
    jest.spyOn(staffDesignationApi, 'fetchStaffById').mockResolvedValue(avaStaffProfile);
    jest.spyOn(staffDesignationApi, 'fetchMyProfile').mockResolvedValue(avaStaffProfile);

    jest.spyOn(staffDesignationApi, 'fetchDesignations').mockResolvedValue({
      staffId: STAFF_1,
      primaryDesignation: {
        id: 'des-1',
        staffId: STAFF_1,
        designationType: 'stylist',
        customLabel: null,
        isPrimary: true,
        yearsOfExperience: 5,
      },
      designations: [
        {
          id: 'des-1',
          staffId: STAFF_1,
          designationType: 'stylist',
          customLabel: null,
          isPrimary: true,
          yearsOfExperience: 5,
        },
        {
          id: 'des-2',
          staffId: STAFF_1,
          designationType: 'makeup_artist',
          customLabel: null,
          isPrimary: false,
          yearsOfExperience: 3,
        },
      ],
    });

    jest.spyOn(staffDesignationApi, 'fetchSkills').mockResolvedValue({
      staffId: STAFF_1,
      totalSkills: 2,
      verifiedCount: 1,
      skills: [
        {
          id: 'sk-1',
          staffId: STAFF_1,
          skillName: 'Balayage',
          proficiencyLevel: 'master',
          verificationStatus: 'manager_verified',
          verifiedBy: { id: 'owner-1', displayName: 'Olivia Owner' },
          verifiedAt: '2026-10-01T10:00:00.000Z',
        },
        {
          id: 'sk-2',
          staffId: STAFF_1,
          skillName: 'Keratin Treatment',
          proficiencyLevel: 'expert',
          verificationStatus: 'self_declared',
        },
      ],
    });

    jest.spyOn(staffDesignationApi, 'fetchAssignedServices').mockResolvedValue({
      staffId: STAFF_1,
      totalAssigned: 1,
      activeCount: 1,
      assignments: [
        {
          id: 'assign-1',
          serviceId: 'srv-1',
          serviceName: 'Luxury Haircut & Blowdry',
          categoryName: 'Hair Care',
          categoryId: 'cat-1',
          catalogDurationMinutes: 45,
          durationOverrideMinutes: 60,
          effectiveDurationMinutes: 60,
          basePriceAmount: 1200,
          isActive: true,
          branchOverridesCount: 1,
        },
      ],
    });

    jest
      .spyOn(staffDesignationApi, 'fetchAvailableCatalogServices')
      .mockResolvedValue({
        items: [
          {
            id: 'srv-2',
            name: 'Global Hair Color',
            categoryId: 'cat-1',
            categoryName: 'Hair Care',
            baseDurationMinutes: 90,
            basePriceAmount: 3500,
            isAssigned: false,
            isActive: false,
            isSuggested: true,
            suggestionReason: 'Matches verified skill: balayage',
          },
        ],
        total: 1,
        totalPages: 1,
      });

    jest.spyOn(staffDesignationApi, 'fetchBranchAvailability').mockResolvedValue({
      staffId: STAFF_1,
      assignedBranches: [
        { id: BRANCH_MAIN, name: 'Main Flagship', code: 'MAIN', isHomeBranch: true },
        { id: BRANCH_WEST, name: 'West End', code: 'WEST', isHomeBranch: false },
      ],
      matrix: [
        {
          staffServiceId: 'assign-1',
          serviceId: 'srv-1',
          serviceName: 'Luxury Haircut & Blowdry',
          exceptionsCount: 1,
          branchAvailability: [
            {
              branchId: BRANCH_MAIN,
              branchName: 'Main Flagship',
              branchCode: 'MAIN',
              isHomeBranch: true,
              isAvailable: true,
              isOverride: false,
            },
            {
              branchId: BRANCH_WEST,
              branchName: 'West End',
              branchCode: 'WEST',
              isHomeBranch: false,
              isAvailable: false,
              isOverride: true,
              reason: 'Equipment setup pending',
            },
          ],
        },
      ],
    });

    jest.spyOn(staffDesignationApi, 'fetchCommissionConfig').mockResolvedValue({
      staffId: STAFF_1,
      isCommissionEligible: true,
      overrides: [
        {
          id: 'ov-1',
          staffId: STAFF_1,
          serviceId: 'srv-1',
          commissionType: 'percentage',
          commissionValue: 18,
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          effectiveTo: null,
          service: { id: 'srv-1', name: 'Luxury Haircut & Blowdry' },
        },
      ],
      resolvedServices: [
        {
          serviceId: 'srv-1',
          serviceName: 'Luxury Haircut & Blowdry',
          categoryName: 'Hair Care',
          isEligible: true,
          effectiveType: 'percentage',
          effectiveValue: 18,
          source: 'service_override',
          sourceLabel: 'Service-specific override',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          effectiveTo: null,
        },
      ],
    });
  });

  afterEach(() => {
    activeClients.forEach((c) => c.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC portal entry, Service Staff self-isolation, and missing-permission gates', async () => {
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-employees-button')).toBeTruthy();
    expect(screen.queryByTestId('staff-home-designations-button')).toBeNull();

    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-employees-button')).toBeTruthy();
    expect(screen.queryByTestId('more-designations-button')).toBeNull();

    await renderWithProviders(<StaffDesignationDirectoryScreen />);
    await waitFor(() => {
      expect(screen.getByTestId(`staff-designation-item-${STAFF_1}`)).toBeTruthy();
    });

    // Switch to SERVICE_STAFF (non-management): sees self shortcuts & My Services screen
    await act(async () => {
      useAuthStore.setState({ user: serviceStaffUser });
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-my-services-button')).toBeTruthy();

    await renderWithProviders(<StaffDesignationDirectoryScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('open-own-designation-workspace-btn')).toBeTruthy();
      expect(screen.getByTestId('open-my-services-btn')).toBeTruthy();
    });

    await renderWithProviders(<StaffMyServicesScreen />);
    await waitFor(() => {
      expect(screen.getByText('Luxury Haircut & Blowdry')).toBeTruthy();
      expect(screen.getByText('Balayage')).toBeTruthy();
    });

    // Unauthorized role blocked at route boundary
    await act(async () => {
      useAuthStore.setState({ user: frontDeskNoAccess });
    });
    await renderWithProviders(
      <RoutePermissionGate
        policy={{
          allowedRoles: [
            OFFICIAL_ROLE_SLUGS.OWNER,
            OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
          ],
          requiredAnyPermissions: ['staff_designation.view'],
        }}
      >
        <StaffDesignationWorkspaceScreen staffId={STAFF_1} />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('supports Designations CRUD, custom Other validation, and Primary Designation switching', async () => {
    const createSpy = jest
      .spyOn(staffDesignationApi, 'createDesignation')
      .mockResolvedValue({
        id: 'des-3',
        staffId: STAFF_1,
        designationType: 'other',
        customLabel: 'Bridal Colorist',
        isPrimary: false,
        yearsOfExperience: 7,
      });
    const setPrimarySpy = jest
      .spyOn(staffDesignationApi, 'setPrimaryDesignation')
      .mockResolvedValue({
        id: 'des-2',
        staffId: STAFF_1,
        designationType: 'makeup_artist',
        isPrimary: true,
      });

    await renderWithProviders(<StaffDesignationWorkspaceScreen staffId={STAFF_1} />);

    await waitFor(() => {
      expect(screen.getByTestId('primary-designation-hero')).toBeTruthy();
      expect(screen.getByTestId('designation-card-des-2')).toBeTruthy();
    });

    // Switch primary
    await fireEvent.press(screen.getByTestId('set-primary-designation-des-2'));
    await waitFor(() => {
      expect(setPrimarySpy).toHaveBeenCalledWith(STAFF_1, 'des-2', ORG_ID);
    });

    // Add custom "other" designation
    await fireEvent.press(screen.getByTestId('add-designation-btn'));
    await fireEvent.press(screen.getByTestId('designation-type-select'));
    await fireEvent.press(screen.getByText('Other (Custom)'));

    // Submitting without custom label triggers validation
    await fireEvent.press(screen.getByTestId('designation-submit-btn'));
    expect(
      screen.getByText('Custom designation label is required when designation is Other'),
    ).toBeTruthy();

    await fireEvent.changeText(
      screen.getByTestId('designation-custom-label-input'),
      'Bridal Colorist',
    );
    await fireEvent.changeText(
      screen.getByTestId('designation-experience-input'),
      '7',
    );
    await fireEvent.press(screen.getByTestId('designation-submit-btn'));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        STAFF_1,
        {
          designationType: 'other',
          customLabel: 'Bridal Colorist',
          yearsOfExperience: 7,
          isPrimary: false,
        },
        ORG_ID,
      );
    });
  });

  it('supports Skills filtering, manager verification, and blocks self-verification', async () => {
    const verifySpy = jest
      .spyOn(staffDesignationApi, 'verifySkill')
      .mockResolvedValue({
        id: 'sk-2',
        staffId: STAFF_1,
        skillName: 'Keratin Treatment',
        proficiencyLevel: 'expert',
        verificationStatus: 'manager_verified',
      });

    await renderWithProviders(
      <StaffDesignationWorkspaceScreen staffId={STAFF_1} initialTab="skills" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('skill-card-sk-1')).toBeTruthy();
      expect(screen.getByTestId('skill-card-sk-2')).toBeTruthy();
    });

    // Filter self-declared skills
    await fireEvent.press(screen.getByTestId('skills-filter-SELF_DECLARED'));
    expect(screen.queryByTestId('skill-card-sk-1')).toBeNull();
    expect(screen.getByTestId('skill-card-sk-2')).toBeTruthy();

    // Verify skill as Olivia Owner
    await fireEvent.press(screen.getByTestId('verify-skill-btn-sk-2'));
    await fireEvent.changeText(
      screen.getByTestId('verify-skill-note-input'),
      'Live client evaluation passed',
    );
    await fireEvent.press(screen.getByTestId('verify-skill-confirm-btn'));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith(
        STAFF_1,
        'sk-2',
        'Live client evaluation passed',
        ORG_ID,
      );
    });

    // Self-verification guard: Ava cannot verify her own skill even with permission
    await act(async () => {
      useAuthStore.setState({ user: serviceStaffUser });
    });
    await renderWithProviders(
      <StaffDesignationWorkspaceScreen staffId={STAFF_1} initialTab="skills" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId('skill-card-sk-2')).toBeTruthy();
    });
    expect(screen.queryByTestId('verify-skill-btn-sk-2')).toBeNull();
  });

  it('supports Services bulk assign, Branch Availability overrides, and Commission Rules + CSV share', async () => {
    const bulkSpy = jest
      .spyOn(staffDesignationApi, 'bulkAssignServices')
      .mockResolvedValue({ success: true });
    const branchSetSpy = jest
      .spyOn(staffDesignationApi, 'setBranchOverride')
      .mockResolvedValue({ success: true });
    const eligSpy = jest
      .spyOn(staffDesignationApi, 'setCommissionEligibility')
      .mockResolvedValue({ success: true });
    const createOvSpy = jest
      .spyOn(staffDesignationApi, 'createCommissionOverride')
      .mockResolvedValue({ id: 'ov-2' });
    const shareSpy = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });

    // Services tab
    await renderWithProviders(
      <StaffDesignationWorkspaceScreen staffId={STAFF_1} initialTab="services" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId('assigned-service-card-assign-1')).toBeTruthy();
      expect(screen.getByTestId('suggested-services-banner')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('assign-services-btn'));
    await fireEvent.press(screen.getByTestId('catalog-service-item-srv-2'));
    await fireEvent.changeText(
      screen.getByTestId('assign-services-duration-input'),
      '75',
    );
    await fireEvent.press(screen.getByTestId('assign-services-submit-btn'));

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenCalledWith(
        STAFF_1,
        { serviceIds: ['srv-2'], defaultDurationOverrideMinutes: 75 },
        ORG_ID,
      );
    });

    // Branch Availability tab
    await fireEvent.press(screen.getByText('Branch Availability'));
    await waitFor(() => {
      expect(
        screen.getByTestId(`set-branch-unavailable-assign-1-${BRANCH_MAIN}`),
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByTestId(`set-branch-unavailable-assign-1-${BRANCH_MAIN}`),
    );
    await fireEvent.press(screen.getByTestId('branch-override-unavailable-btn'));
    await fireEvent.changeText(
      screen.getByTestId('branch-override-reason-input'),
      'Spa room under maintenance',
    );
    await fireEvent.press(screen.getByTestId('branch-override-submit-btn'));

    await waitFor(() => {
      expect(branchSetSpy).toHaveBeenCalledWith(
        STAFF_1,
        'assign-1',
        {
          branchId: BRANCH_MAIN,
          isAvailable: false,
          reason: 'Spa room under maintenance',
        },
        ORG_ID,
      );
    });

    // Commission Rules tab
    await fireEvent.press(screen.getByText('Commission Rules'));
    await waitFor(() => {
      expect(screen.getByTestId('commission-eligibility-card')).toBeTruthy();
      expect(screen.getByTestId('resolved-commission-card-srv-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('export-commission-csv-btn'));
    expect(shareSpy).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('toggle-commission-eligibility-btn'));
    await waitFor(() => {
      expect(eligSpy).toHaveBeenCalledWith(STAFF_1, false, ORG_ID);
    });

    await fireEvent.press(screen.getByTestId('add-commission-override-btn'));
    await fireEvent.changeText(
      screen.getByTestId('commission-value-input'),
      '120',
    );
    await fireEvent.press(screen.getByTestId('commission-override-submit-btn'));
    expect(
      screen.getByText('Commission percentage cannot exceed 100%'),
    ).toBeTruthy();

    await fireEvent.changeText(
      screen.getByTestId('commission-value-input'),
      '15',
    );
    await fireEvent.press(screen.getByTestId('commission-override-submit-btn'));

    await waitFor(() => {
      expect(createOvSpy).toHaveBeenCalledWith(
        STAFF_1,
        expect.objectContaining({
          serviceId: null,
          commissionType: 'percentage',
          commissionValue: 15,
        }),
        ORG_ID,
      );
    });
  });
});
