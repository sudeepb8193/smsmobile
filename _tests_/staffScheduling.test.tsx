import type { ReactNode } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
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
import {
  StaffHomeScreen,
  StaffMoreScreen,
  staffApi,
  type StaffRecord,
} from '@/features/staff';
import {
  StaffSchedulingWorkspaceScreen,
  StaffSelfScheduleScreen,
  staffSchedulingApi,
} from '@/features/staff-scheduling';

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

const ORG_ID = 'org-sched-1';
const BRANCH_MAIN = 'branch-sched-1';
const STAFF_1 = 'staff-ava-1';
const STAFF_2 = 'staff-noah-2';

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
    'staff_schedule.view',
    'staff_schedule.create',
    'staff_schedule.update',
    'staff_schedule.delete',
    'staff_schedule.manage',
    'staff_schedule.approve',
    'staff.view',
    'branches.view',
  ],
  effectivePermissions: [],
};

const superAdminUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'sa-1',
  displayName: 'Sam SuperAdmin',
  email: 'sa@sms.in',
  organizationId: null,
  role: 'Super Admin',
  roleSlug: 'super-admin',
  roles: ['super-admin'],
  permissions: ['*'],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'user-ava-1',
  displayName: 'Ava Stylist',
  email: 'ava@salon.in',
  role: 'Service Staff',
  roleSlug: 'service-staff',
  roles: ['service-staff'],
  permissions: [
    'staff.view',
    'staff_schedule.view',
    'staff_schedule.create',
    'staff_schedule.manage',
    'staff_schedule.delete',
  ],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'cust-1',
  displayName: 'Cara Customer',
  email: 'cara@example.com',
  role: 'Customer',
  roleSlug: 'customer',
  roles: ['customer'],
  permissions: [],
};

const mockStaffList: StaffRecord[] = [
  {
    id: STAFF_1,
    organizationId: ORG_ID,
    homeBranchId: BRANCH_MAIN,
    employeeCode: 'EMP-0001',
    fullName: 'Ava Stylist',
    employmentStatus: 'active',
    currentDesignation: 'Senior Stylist',
    createdAt: '2026-01-01T00:00:00.000Z',
    homeBranch: { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN' },
  },
  {
    id: STAFF_2,
    organizationId: ORG_ID,
    homeBranchId: BRANCH_MAIN,
    employeeCode: 'EMP-0002',
    fullName: 'Noah Colorist',
    employmentStatus: 'active',
    currentDesignation: 'Colorist',
    createdAt: '2026-01-02T00:00:00.000Z',
    homeBranch: { id: BRANCH_MAIN, name: 'Main Studio', code: 'MAIN' },
  },
];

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
    ],
    selectedBranch: {
      id: BRANCH_MAIN,
      name: 'Main Studio',
      code: 'MAIN',
      status: 'active',
    },
  });
}

describe('Module 07 — Staff Scheduling (Web Parity + RBAC)', () => {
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
      ],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1 },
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
      ],
      meta: { total: 1, page: 1, limit: 50, totalPages: 1 },
    });

    jest.spyOn(staffApi, 'fetchStaffList').mockResolvedValue({
      items: mockStaffList,
      total: 2,
      totalPages: 1,
    });
    jest.spyOn(staffApi, 'fetchMyProfile').mockResolvedValue(mockStaffList[0]!);

    jest.spyOn(staffSchedulingApi, 'fetchSchedulingOverview').mockResolvedValue({
      date: '2026-12-20',
      organizationId: ORG_ID,
      branchId: BRANCH_MAIN,
      kpis: {
        totalActiveStaff: 8,
        scheduledToday: 6,
        currentlyWorking: 4,
        onDayOffToday: 2,
        overridesTodayCount: 1,
        blockedTimeTodayCount: 1,
        upcomingChangesCount: 2,
      },
      recentOverrides: [
        {
          id: 'ovr-recent-1',
          staffName: 'Ava Stylist',
          type: 'extra_shift',
          reason: 'Bridal party',
          startTime: '09:00',
          endTime: '17:00',
          date: '2026-12-21',
        },
      ],
      branchCoverage: [
        {
          branchId: BRANCH_MAIN,
          branchName: 'Main Studio',
          branchCode: 'MAIN',
          totalStaff: 8,
          scheduledToday: 6,
          coveragePercent: 75,
        },
      ],
      availabilityTrend: [
        { day: 'Mon', working: 6, onLeave: 2 },
        { day: 'Tue', working: 7, onLeave: 1 },
        { day: 'Wed', working: 6, onLeave: 2 },
        { day: 'Thu', working: 5, onLeave: 3 },
        { day: 'Fri', working: 7, onLeave: 1 },
        { day: 'Sat', working: 8, onLeave: 0 },
        { day: 'Sun', working: 4, onLeave: 4 },
      ],
    });

    jest.spyOn(staffSchedulingApi, 'fetchShiftTemplates').mockResolvedValue([
      {
        id: 'tmpl-1',
        organizationId: ORG_ID,
        name: 'Morning Shift',
        startTime: '09:00',
        endTime: '17:00',
        breakStartTime: '13:00',
        breakEndTime: '14:00',
        colorTag: 'blue',
        status: 'active',
        usedInCount: 5,
      },
    ]);

    jest.spyOn(staffSchedulingApi, 'createShiftTemplate').mockResolvedValue({
      id: 'tmpl-2',
      organizationId: ORG_ID,
      name: 'Evening Rush',
      startTime: '12:00',
      endTime: '20:00',
      colorTag: 'purple',
      status: 'active',
    });

    jest.spyOn(staffSchedulingApi, 'retireShiftTemplate').mockResolvedValue({
      id: 'tmpl-1',
      organizationId: ORG_ID,
      name: 'Morning Shift',
      startTime: '09:00',
      endTime: '17:00',
      colorTag: 'blue',
      status: 'inactive',
    });

    jest.spyOn(staffSchedulingApi, 'fetchBranchTeamSchedule').mockResolvedValue({
      branchId: BRANCH_MAIN,
      weekStartDate: '2026-12-14',
      weekEndDate: '2026-12-20',
      totalStaff: 2,
      teamGrid: [
        {
          staff: mockStaffList[0]!,
          days: [1, 2, 3, 4, 5, 6, 0].map((dayOfWeek, i) => ({
            date: `2026-12-${14 + i}`,
            dayOfWeek,
            isWorking: dayOfWeek !== 0,
            startTime: dayOfWeek !== 0 ? '09:00' : null,
            endTime: dayOfWeek !== 0 ? '17:00' : null,
            templateName: dayOfWeek !== 0 ? 'Morning Shift' : null,
            blocksCount: 0,
          })),
        },
      ],
    });

    jest
      .spyOn(staffSchedulingApi, 'fetchStaffWeeklySchedule')
      .mockResolvedValue([
        {
          staffId: STAFF_1,
          effectiveFrom: '2026-12-01',
          effectiveTo: null,
          days: [1, 2, 3, 4, 5, 6, 0].map((dayOfWeek) => ({
            dayOfWeek,
            isWorking: dayOfWeek !== 0,
            shiftTemplateId: dayOfWeek !== 0 ? 'tmpl-1' : null,
          })),
        },
      ]);

    jest.spyOn(staffSchedulingApi, 'saveWeeklySchedule').mockResolvedValue({
      staffId: STAFF_1,
      effectiveFrom: '2026-12-20',
      effectiveTo: null,
      days: [],
    });

    jest.spyOn(staffSchedulingApi, 'copyWeeklySchedule').mockResolvedValue({
      message: 'Copied',
      count: 1,
    });

    jest
      .spyOn(staffSchedulingApi, 'fetchAvailabilityPreferences')
      .mockResolvedValue([
        {
          id: 'pref-1',
          staffId: STAFF_1,
          dayOfWeek: 2,
          startTime: '09:00',
          endTime: '17:00',
          preferenceType: 'preferred',
          note: 'Prefer morning shifts',
          staff: mockStaffList[0],
        },
      ]);

    jest
      .spyOn(staffSchedulingApi, 'createAvailabilityPreference')
      .mockResolvedValue({
        id: 'pref-2',
        staffId: STAFF_1,
        dayOfWeek: 3,
        preferenceType: 'avoid',
        note: 'Evening class',
      });

    jest.spyOn(staffSchedulingApi, 'fetchScheduleOverrides').mockResolvedValue([
      {
        id: 'ovr-1',
        staffId: STAFF_1,
        overrideDate: '2026-12-22',
        overrideType: 'extra_shift',
        startTime: '10:00',
        endTime: '18:00',
        reason: 'Holiday demand',
        approvalStatus: 'pending',
        staff: mockStaffList[0],
      },
    ]);

    jest
      .spyOn(staffSchedulingApi, 'reviewScheduleOverride')
      .mockResolvedValue({
        id: 'ovr-1',
        staffId: STAFF_1,
        overrideDate: '2026-12-22',
        overrideType: 'extra_shift',
        reason: 'Holiday demand',
        approvalStatus: 'approved',
      });

    jest.spyOn(staffSchedulingApi, 'createShiftSwap').mockResolvedValue({});

    jest.spyOn(staffSchedulingApi, 'fetchBlockedTimes').mockResolvedValue([
      {
        id: 'blk-1',
        staffId: STAFF_1,
        branchId: BRANCH_MAIN,
        blockDate: '2026-12-23',
        startTime: '13:00',
        endTime: '15:00',
        reasonCategory: 'training',
        note: 'Color masterclass',
        isRecurring: true,
        staff: mockStaffList[0],
      },
    ]);

    jest.spyOn(staffSchedulingApi, 'bulkCreateBlockedTime').mockResolvedValue([]);
    jest.spyOn(staffSchedulingApi, 'createBlockedTime').mockResolvedValue({
      id: 'blk-2',
      staffId: STAFF_1,
      branchId: BRANCH_MAIN,
      blockDate: '2026-12-24',
      startTime: '13:00',
      endTime: '15:00',
      reasonCategory: 'personal',
    });
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('shows Staff Scheduling for Owner, hides from Super Admin, shows My Schedule for Service Staff, and blocks Customer', async () => {
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-scheduling-button')).toBeTruthy();

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-scheduling-button')).toBeNull();

    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-my-schedule-button')).toBeTruthy();
    expect(screen.queryByTestId('more-scheduling-button')).toBeNull();

    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(
      <RoutePermissionGate
        title="Staff Scheduling"
        policy={{
          allowedRoles: [
            OFFICIAL_ROLE_SLUGS.OWNER,
            OFFICIAL_ROLE_SLUGS.BRANCH_MANAGER,
            OFFICIAL_ROLE_SLUGS.FRONT_DESK,
          ],
          requiredPermission: 'staff_schedule.view',
        }}
      >
        <StaffSchedulingWorkspaceScreen />
      </RoutePermissionGate>,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('renders Scheduling Overview KPIs, branch coverage, trend chart, and Quick Actions', async () => {
    await renderWithProviders(<StaffSchedulingWorkspaceScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('scheduling-overview-tab')).toBeTruthy();
      expect(screen.getByText('Main Studio')).toBeTruthy();
      expect(screen.getByText('75%')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('quick-action-view-calendar'));
    await waitFor(() => {
      expect(screen.getByTestId('weekly-schedule-tab')).toBeTruthy();
    });
  });

  it('supports Shift Templates creation validation, creation, and retirement', async () => {
    await renderWithProviders(
      <StaffSchedulingWorkspaceScreen initialTab="templates" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('shift-template-card-tmpl-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('scheduling-top-action-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('shift-template-modal')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('shift-template-submit-btn'));
    await waitFor(() => {
      expect(screen.getByText('Template name is required')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('shift-template-name-input'),
      'Evening Rush',
    );
    await fireEvent.press(screen.getByTestId('shift-template-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.createShiftTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Evening Rush',
          startTime: '09:00',
          endTime: '17:00',
          branchId: null,
        }),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId('retire-template-tmpl-1'));
    await waitFor(() => {
      expect(staffSchedulingApi.retireShiftTemplate).toHaveBeenCalledWith(
        'tmpl-1',
        ORG_ID,
      );
    });
  });

  it('edits weekly schedule and copies schedule in Team Schedule tab', async () => {
    await renderWithProviders(
      <StaffSchedulingWorkspaceScreen initialTab="weekly" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`team-schedule-row-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId(`edit-staff-schedule-${STAFF_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('weekly-schedule-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('weekly-schedule-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.saveWeeklySchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          days: expect.arrayContaining([
            expect.objectContaining({ dayOfWeek: 1, isWorking: true }),
          ]),
        }),
        ORG_ID,
      );
      expect(screen.queryByTestId('weekly-schedule-modal')).toBeNull();
    });

    await fireEvent.press(screen.getByTestId('weekly-copy-schedule-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('copy-schedule-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('copy-select-all-btn'));
    await fireEvent.press(screen.getByTestId('copy-schedule-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.copyWeeklySchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceStaffId: STAFF_1,
          targetStaffIds: [STAFF_2],
        }),
        ORG_ID,
      );
    });
  });

  it('approves pending override and submits shift swap in Overrides tab', async () => {
    await renderWithProviders(
      <StaffSchedulingWorkspaceScreen initialTab="overrides" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('override-card-ovr-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('approve-override-ovr-1'));
    await waitFor(() => {
      expect(staffSchedulingApi.reviewScheduleOverride).toHaveBeenCalledWith(
        'ovr-1',
        { status: 'approved' },
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId('open-shift-swap-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('shift-swap-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('shift-swap-reason-input'),
      'Mutual coverage',
    );
    await fireEvent.press(screen.getByTestId('shift-swap-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.createShiftSwap).toHaveBeenCalledWith(
        expect.objectContaining({
          staffAId: STAFF_1,
          staffBId: STAFF_2,
          reason: 'Mutual coverage',
        }),
        ORG_ID,
      );
    });
  });

  it('creates bulk blocked time in Block Time tab', async () => {
    await renderWithProviders(
      <StaffSchedulingWorkspaceScreen initialTab="blocked" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('blocked-card-blk-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('scheduling-top-action-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('blocked-time-modal')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('block-mode-bulk'));
    await fireEvent.press(screen.getByTestId('blocked-time-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.bulkCreateBlockedTime).toHaveBeenCalledWith(
        expect.objectContaining({
          staffIds: [STAFF_1],
          branchId: BRANCH_MAIN,
          reasonCategory: 'training',
        }),
        ORG_ID,
      );
    });
  });

  it('renders StaffSelfScheduleScreen and submits preference & personal blocked time', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffSelfScheduleScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('self-schedule-hero')).toBeTruthy();
      expect(screen.getByTestId('self-day-card-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('self-add-pref-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('preference-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('pref-type-avoid'));
    await fireEvent.press(screen.getByTestId('preference-submit-btn'));

    await waitFor(() => {
      expect(
        staffSchedulingApi.createAvailabilityPreference,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          preferenceType: 'avoid',
        }),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId('self-block-time-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('blocked-time-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('blocked-time-submit-btn'));

    await waitFor(() => {
      expect(staffSchedulingApi.createBlockedTime).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          reasonCategory: 'personal',
        }),
        ORG_ID,
      );
    });
  });
});
