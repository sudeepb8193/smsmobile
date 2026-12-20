import type { ReactElement } from 'react';
import { Share } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { SmsThemeProvider } from '@/theme';
import { apiClient } from '@/lib/api/client';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { branchApi } from '@/features/branches';
import { staffApi } from '@/features/staff';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff/screens';
import {
  StaffLeaveWorkspaceScreen,
  staffLeaveApi,
} from '@/features/staff-leave';
import type { AuthenticatedUser } from '@/types';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: [] })),
}));

const ORG_ID = 'org-leave-1';
const BRANCH_MAIN = 'branch-main-1';
const STAFF_1 = 'staff-ava-1';
const TYPE_AL = 'lt-annual-1';

const ownerUser: AuthenticatedUser = {
  id: 'usr-owner-1',
  email: 'owner@salon.com',
  displayName: 'Olivia Owner',
  role: 'Owner',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: [OFFICIAL_ROLE_SLUGS.OWNER],
  permissions: [
    'staff_leave.view',
    'staff_leave.create',
    'staff_leave.update',
    'staff_leave.approve',
    'staff_leave.reject',
    'staff_leave.manage',
    'staff_leave.export',
    'staff.view',
    'branches.view',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon', status: 'active' },
  status: 'active',
};

const superAdminUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-sa-1',
  email: 'sa@platform.com',
  displayName: 'Super Admin',
  role: 'Super Admin',
  roleSlug: OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  roles: [OFFICIAL_ROLE_SLUGS.SUPER_ADMIN],
  permissions: ['*'],
  organizationName: 'Platform',
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-staff-1',
  email: 'ava@salon.com',
  displayName: 'Ava Stylist',
  role: 'Service Staff',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF],
  permissions: ['staff_leave.view', 'staff_leave.create', 'staff_leave.update'],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-cust-1',
  email: 'cust@salon.com',
  displayName: 'Chloe Customer',
  role: 'Customer',
  roleSlug: OFFICIAL_ROLE_SLUGS.CUSTOMER,
  roles: [OFFICIAL_ROLE_SLUGS.CUSTOMER],
  permissions: ['appointments.customer_book'],
};

const activeClients: QueryClient[] = [];

async function renderWithProviders(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  activeClients.push(client);

  let utils!: ReturnType<typeof render>;
  await act(async () => {
    utils = render(
      <SafeAreaProvider>
        <QueryClientProvider client={client}>
          <SmsThemeProvider>{ui}</SmsThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
  });
  return utils;
}

function seedAuth(user: AuthenticatedUser) {
  useAuthStore.setState({
    status: 'AUTHENTICATED',
    user,
  });
  useBranchStore.setState({
    selectedOrganization: {
      id: ORG_ID,
      name: 'Aura Salon',
      slug: 'aura-salon',
      status: 'active',
    },
    availableBranches: [
      {
        id: BRANCH_MAIN,
        organizationId: ORG_ID,
        name: 'Main Studio',
        code: 'MAIN',
        status: 'active',
      },
    ],
    selectedBranch: {
      id: BRANCH_MAIN,
      name: 'Main Studio',
      code: 'MAIN',
      status: 'active',
    },
  });
}

describe('Module 09 — Staff Leave (Web Parity + RBAC)', () => {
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
      items: [
        {
          id: STAFF_1,
          fullName: 'Ava Stylist',
          employeeCode: 'EMP-001',
          homeBranchId: BRANCH_MAIN,
        } as never,
      ],
      total: 1,
      totalPages: 1,
    });

    jest.spyOn(staffLeaveApi, 'fetchLeaveTypes').mockResolvedValue([
      {
        id: TYPE_AL,
        name: 'Annual Leave',
        code: 'AL',
        isPaid: true,
        accrualMethod: 'annual_grant',
        annualEntitlementDays: 18,
        maxCarryForwardDays: 5,
        minNoticeDays: 1,
        status: 'active',
      },
    ]);

    jest.spyOn(staffLeaveApi, 'createLeaveType').mockResolvedValue({
      id: 'lt-new-2',
      name: 'Sick Leave',
      code: 'SL',
      isPaid: true,
      accrualMethod: 'annual_grant',
      annualEntitlementDays: 10,
      status: 'active',
    });

    jest
      .spyOn(staffLeaveApi, 'updateLeaveTypeStatus')
      .mockResolvedValue({} as never);
    jest
      .spyOn(staffLeaveApi, 'seedDefaultLeaveTypes')
      .mockResolvedValue({ success: true, message: 'Seeded defaults' });

    jest.spyOn(staffLeaveApi, 'fetchMyLeaveBalances').mockResolvedValue([
      {
        id: 'bal-1',
        staffId: STAFF_1,
        leaveTypeId: TYPE_AL,
        entitledDays: 18,
        usedDays: 3,
        pendingDays: 1,
        availableDays: 14,
        leaveType: { id: TYPE_AL, name: 'Annual Leave', code: 'AL', isPaid: true },
      },
    ]);

    jest.spyOn(staffLeaveApi, 'fetchMyLeaveRequests').mockResolvedValue([
      {
        id: 'req-my-1',
        staffId: STAFF_1,
        leaveTypeId: TYPE_AL,
        startDate: '2026-12-28',
        endDate: '2026-12-29',
        totalDays: 2,
        reason: 'Year-end family trip',
        status: 'pending',
        leaveType: { id: TYPE_AL, name: 'Annual Leave', code: 'AL', isPaid: true },
      },
    ]);

    jest
      .spyOn(staffLeaveApi, 'fetchLeaveRequests')
      .mockImplementation(async (params = {}) => {
        if ((params.page ?? 1) === 1) {
          return {
            total: 2,
            meta: { total: 2, page: 1, limit: 15, totalPages: 2 },
            data: [
              {
                id: 'req-1',
                staffId: STAFF_1,
                leaveTypeId: TYPE_AL,
                startDate: '2026-12-24',
                endDate: '2026-12-25',
                totalDays: 2,
                reason: 'Holiday travel',
                status: 'pending',
                staff: {
                  id: STAFF_1,
                  fullName: 'Ava Stylist',
                  employeeCode: 'EMP-001',
                },
                leaveType: {
                  id: TYPE_AL,
                  name: 'Annual Leave',
                  code: 'AL',
                  isPaid: true,
                },
              },
            ],
          };
        }
        return {
          total: 2,
          meta: { total: 2, page: 2, limit: 15, totalPages: 2 },
          data: [
            {
              id: 'req-2',
              staffId: STAFF_1,
              leaveTypeId: TYPE_AL,
              startDate: '2026-12-10',
              endDate: '2026-12-10',
              totalDays: 1,
              reason: 'Dental appointment',
              status: 'approved',
              staff: {
                id: STAFF_1,
                fullName: 'Ava Stylist',
                employeeCode: 'EMP-001',
              },
              leaveType: {
                id: TYPE_AL,
                name: 'Annual Leave',
                code: 'AL',
                isPaid: true,
              },
            },
          ],
        };
      });

    jest.spyOn(staffLeaveApi, 'fetchPendingApprovals').mockResolvedValue({
      total: 1,
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
      data: [
        {
          id: 'req-1',
          staffId: STAFF_1,
          leaveTypeId: TYPE_AL,
          startDate: '2026-12-24',
          endDate: '2026-12-25',
          totalDays: 2,
          reason: 'Holiday travel',
          status: 'pending',
          staff: {
            id: STAFF_1,
            fullName: 'Ava Stylist',
            employeeCode: 'EMP-001',
          },
          leaveType: {
            id: TYPE_AL,
            name: 'Annual Leave',
            code: 'AL',
            isPaid: true,
          },
          balanceMetrics: { availableDays: 14 },
        },
      ],
    });

    jest.spyOn(staffLeaveApi, 'fetchStaffBalances').mockResolvedValue({
      total: 1,
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
      data: [
        {
          id: 'bal-1',
          staffId: STAFF_1,
          leaveTypeId: TYPE_AL,
          entitledDays: 18,
          accruedDays: 18,
          usedDays: 3,
          pendingDays: 1,
          availableDays: 14,
          staff: {
            id: STAFF_1,
            fullName: 'Ava Stylist',
            employeeCode: 'EMP-001',
          },
          leaveType: {
            id: TYPE_AL,
            name: 'Annual Leave',
            code: 'AL',
            isPaid: true,
          },
        },
      ],
    });

    jest
      .spyOn(staffLeaveApi, 'applyForLeave')
      .mockResolvedValue({ success: true, message: 'Applied' });
    jest
      .spyOn(staffLeaveApi, 'cancelLeaveRequest')
      .mockResolvedValue({ success: true, message: 'Cancelled' });
    jest
      .spyOn(staffLeaveApi, 'reviewLeaveRequest')
      .mockResolvedValue({ success: true, message: 'Reviewed' });
    jest
      .spyOn(staffLeaveApi, 'adjustStaffBalance')
      .mockResolvedValue({ success: true, message: 'Adjusted' });
    jest
      .spyOn(staffLeaveApi, 'processMonthlyAccrual')
      .mockResolvedValue({ success: true, message: 'Accrued' });
    jest
      .spyOn(staffLeaveApi, 'processCarryForward')
      .mockResolvedValue({ success: true, message: 'Rolled over' });

    jest.spyOn(staffLeaveApi, 'fetchLeaveCalendar').mockResolvedValue([
      {
        id: 'cal-1',
        staffName: 'Ava Stylist',
        startDate: '2026-12-20',
        endDate: '2026-12-21',
      },
    ]);

    jest.spyOn(staffLeaveApi, 'fetchBlackoutPeriods').mockResolvedValue([
      {
        id: 'bp-1',
        name: 'New Year Rush',
        startDate: '2026-12-30',
        endDate: '2027-01-02',
        restrictionType: 'block_all',
        isActive: true,
      },
    ]);
    jest
      .spyOn(staffLeaveApi, 'createBlackoutPeriod')
      .mockResolvedValue({
        id: 'bp-2',
        name: 'Christmas Peak',
        startDate: '2026-12-24',
        endDate: '2026-12-26',
        restrictionType: 'limit_percentage',
        maxPercentageStaffOnLeave: 20,
        isActive: true,
      });
    jest
      .spyOn(staffLeaveApi, 'deleteBlackoutPeriod')
      .mockResolvedValue({ success: true });

    jest.spyOn(staffLeaveApi, 'fetchBalanceTransactions').mockResolvedValue({
      total: 1,
      meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
      data: [
        {
          id: 'tx-1',
          staffId: STAFF_1,
          leaveTypeId: TYPE_AL,
          staffName: 'Ava Stylist',
          leaveTypeName: 'Annual Leave',
          transactionType: 'MANUAL_ADJUSTMENT',
          adjustmentDays: 2,
          previousBalance: 12,
          newBalance: 14,
          reason: 'Weekend event compensation',
          createdAt: '2026-12-18T10:00:00.000Z',
        },
      ],
    });

    jest.spyOn(staffLeaveApi, 'fetchLeaveSummaryReport').mockResolvedValue({
      summary: {
        totalDaysTaken: 12,
        totalPaidDays: 10,
        totalUnpaidDays: 2,
        employeesOnLeaveCount: 4,
      },
      breakdown: [
        {
          leaveTypeId: TYPE_AL,
          name: 'Annual Leave',
          code: 'AL',
          isPaid: true,
          totalRequests: 5,
          totalDays: 10,
          avgDaysPerRequest: 2,
        },
      ],
    });
    jest
      .spyOn(staffLeaveApi, 'exportLeaveCsv')
      .mockResolvedValue('Employee,Type,Days\nAva Stylist,AL,10');
    jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC sidebar, tab isolation for Service Staff & Super Admin, and blocks Customer', async () => {
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-leave-button')).toBeTruthy();

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-leave-button')).toBeNull();
    expect(screen.queryByTestId('more-my-leave-button')).toBeNull();

    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-my-leave-button')).toBeTruthy();
    expect(screen.queryByTestId('more-leave-button')).toBeNull();

    await renderWithProviders(<StaffLeaveWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('my-leave-tab')).toBeTruthy();
    });
    expect(screen.queryByTestId('leave-overview-tab')).toBeNull();

    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(<StaffLeaveWorkspaceScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('renders Leave Overview and submits new leave application', async () => {
    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="overview" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('leave-kpi-pending')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('leave-overview-apply-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('apply-leave-modal')).toBeTruthy();
      expect(screen.getByTestId('apply-leave-modal-scroll')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('apply-leave-staff-select'));
    await waitFor(() => {
      expect(screen.getByText('Ava Stylist (EMP-001)')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Ava Stylist (EMP-001)'));

    await fireEvent.press(screen.getByTestId('apply-leave-type-select'));
    await waitFor(() => {
      expect(screen.getByText('Annual Leave (AL) - Paid')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Annual Leave (AL) - Paid'));

    await fireEvent.press(screen.getByTestId('apply-leave-halfday-checkbox'));
    await fireEvent.changeText(
      screen.getByTestId('apply-leave-reason-input'),
      'Personal appointment',
    );
    await fireEvent.press(screen.getByTestId('apply-leave-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.applyForLeave).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          leaveTypeId: TYPE_AL,
          isHalfDay: true,
          halfDayPeriod: 'morning',
          reason: 'Personal appointment',
        }),
      );
    });
  });

  it('supports My Leave quotas & cancellation, Requests Load More, and Approval Review', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="my-leave" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`my-balance-card-${TYPE_AL}`)).toBeTruthy();
      expect(screen.getByTestId('my-leave-req-req-my-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('my-leave-cancel-req-my-1'));
    await waitFor(() => {
      expect(screen.getByText('Yes, Cancel Leave')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Yes, Cancel Leave'));

    await waitFor(() => {
      expect(staffLeaveApi.cancelLeaveRequest).toHaveBeenCalledWith(
        'req-my-1',
        'Cancelled by employee',
      );
    });

    await act(async () => {
      seedAuth(ownerUser);
    });
    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="requests" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('leave-request-card-req-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('requests-load-more-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('leave-request-card-req-2')).toBeTruthy();
    });

    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="approvals" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('approval-card-req-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('approval-review-btn-req-1'));
    await waitFor(() => {
      expect(screen.getByTestId('review-leave-modal')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('review-action-reject'));
    await fireEvent.changeText(
      screen.getByTestId('review-leave-rejection-input'),
      'Peak holiday shift overlap',
    );
    await fireEvent.press(screen.getByTestId('review-leave-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.reviewLeaveRequest).toHaveBeenCalledWith(
        'req-1',
        expect.objectContaining({
          action: 'reject',
          rejectionReason: 'Peak holiday shift overlap',
        }),
      );
    });
  });

  it('commits manual balance adjustments and triggers monthly accrual processing', async () => {
    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="balances" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('balance-card-bal-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('balance-row-adjust-bal-1'));
    await waitFor(() => {
      expect(screen.getByTestId('adjust-balance-modal')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('adjust-days-input'), '+2.5');
    await fireEvent.changeText(
      screen.getByTestId('adjust-reason-input'),
      'Compensatory off granted',
    );
    await fireEvent.press(screen.getByTestId('adjust-balance-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.adjustStaffBalance).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          leaveTypeId: TYPE_AL,
          adjustmentDays: 2.5,
          reason: 'Compensatory off granted',
        }),
      );
    });

    await fireEvent.press(screen.getByTestId('balances-accrual-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('accrual-action-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('accrual-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.processMonthlyAccrual).toHaveBeenCalledWith(
        expect.objectContaining({
          year: expect.any(Number),
          month: expect.any(Number),
        }),
      );
    });
  });

  it('manages Leave Policies, Blackout Periods, Audit Trail, Calendar, and CSV Export', async () => {
    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="policies" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`leave-type-card-${TYPE_AL}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('policies-add-type-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('leave-type-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('leave-type-name-input'),
      'Sick Leave',
    );
    await fireEvent.changeText(screen.getByTestId('leave-type-code-input'), 'SL');
    await fireEvent.press(screen.getByTestId('leave-type-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.createLeaveType).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Sick Leave',
          code: 'SL',
        }),
      );
    });

    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="blackout" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('blackout-card-bp-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('blackout-add-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('blackout-period-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('blackout-name-input'),
      'Christmas Peak',
    );
    await fireEvent.press(screen.getByTestId('blackout-submit-btn'));

    await waitFor(() => {
      expect(staffLeaveApi.createBlackoutPeriod).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Christmas Peak',
          restrictionType: 'block_all',
        }),
      );
    });

    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="adjustments" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId('transaction-card-tx-1')).toBeTruthy();
    });

    await renderWithProviders(
      <StaffLeaveWorkspaceScreen initialTab="reports" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId('leave-report-row-AL')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('leave-reports-export-btn'));
    await waitFor(() => {
      expect(staffLeaveApi.exportLeaveCsv).toHaveBeenCalled();
      expect(Share.share).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Ava Stylist,AL,10'),
        }),
      );
    });
  });
});
