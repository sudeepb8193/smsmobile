import type { ReactElement } from 'react';
import { Share } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SmsThemeProvider } from '@/theme';
import { apiClient } from '@/lib/api/client';
import { SmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import { branchApi } from '@/features/branches';
import { staffApi } from '@/features/staff';
import { StaffHomeScreen, StaffMoreScreen } from '@/features/staff/screens';
import {
  AttendanceKioskScreen,
  StaffAttendanceWorkspaceScreen,
  staffAttendanceApi,
} from '@/features/staff-attendance';
import * as locationService from '@/services/location';
import type { AuthenticatedUser } from '@/types';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted' },
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
  })),
  getCurrentPositionAsync: jest.fn(async () => ({
    coords: { latitude: 12.9716, longitude: 77.5946, accuracy: 10 },
  })),
}));

const ORG_ID = 'org-att-1';
const BRANCH_MAIN = 'branch-main-1';
const STAFF_1 = 'staff-ava-1';
const STAFF_2 = 'staff-noah-2';

const ownerUser: AuthenticatedUser = {
  id: 'usr-owner-1',
  email: 'owner@salon.com',
  displayName: 'Olivia Owner',
  role: 'Owner',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: [OFFICIAL_ROLE_SLUGS.OWNER],
  permissions: [
    'staff_attendance.view',
    'staff_attendance.create',
    'staff_attendance.update',
    'staff_attendance.approve',
    'staff_attendance.reject',
    'staff_attendance.manage',
    'staff_attendance.export',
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

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-fd-1',
  email: 'desk@salon.com',
  displayName: 'Fiona FrontDesk',
  role: 'Front Desk',
  roleSlug: OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  roles: [OFFICIAL_ROLE_SLUGS.FRONT_DESK],
  permissions: ['staff_attendance.view', 'staff_attendance.create'],
};

const accountantUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-acc-1',
  email: 'acc@salon.com',
  displayName: 'Alan Accountant',
  role: 'Accountant',
  roleSlug: OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
  roles: [OFFICIAL_ROLE_SLUGS.ACCOUNTANT],
  permissions: [
    'staff_attendance.view',
    'staff_attendance.approve',
    'staff_attendance.export',
  ],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'usr-staff-1',
  email: 'ava@salon.com',
  displayName: 'Ava Stylist',
  role: 'Service Staff',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: [OFFICIAL_ROLE_SLUGS.SERVICE_STAFF],
  permissions: ['staff_attendance.view', 'staff_attendance.create', 'staff_attendance.update'],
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

describe('Module 08 — Staff Attendance (Web Parity + RBAC)', () => {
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
        {
          id: STAFF_2,
          fullName: 'Noah Barber',
          employeeCode: 'EMP-002',
          homeBranchId: BRANCH_MAIN,
        } as never,
      ],
      total: 2,
      totalPages: 1,
    });

    jest
      .spyOn(staffAttendanceApi, 'fetchAttendanceOverview')
      .mockResolvedValue({
        date: '2026-12-20',
        totalStaff: 10,
        presentToday: 7,
        currentlyCheckedIn: 4,
        lateToday: 1,
        absentToday: 1,
        onLeaveToday: 1,
        halfDayToday: 0,
        punctualityRate: 88,
        pendingCorrections: 2,
        pendingApprovals: 3,
        totalWorkedHoursToday: '28h 30m',
        totalOvertimeHoursToday: '1h 15m',
      });

    jest
      .spyOn(staffAttendanceApi, 'fetchCurrentlyCheckedIn')
      .mockResolvedValue({
        count: 1,
        data: [
          {
            attendanceId: 'att-live-1',
            staffId: STAFF_1,
            employeeCode: 'EMP-001',
            fullName: 'Ava Stylist',
            checkInAt: '2026-12-20T09:05:00.000Z',
            currentDurationMinutes: 195,
            currentDurationFormatted: '3h 15m',
            status: 'present',
          },
        ],
      });

    jest
      .spyOn(staffAttendanceApi, 'fetchDailyAttendance')
      .mockImplementation(async (params = {}) => {
        if ((params.page ?? 1) === 1) {
          return {
            date: '2026-12-20',
            total: 2,
            page: 1,
            limit: 15,
            totalPages: 2,
            data: [
              {
                staffId: STAFF_1,
                attendanceId: 'att-1',
                employeeCode: 'EMP-001',
                fullName: 'Ava Stylist',
                designation: 'Senior Stylist',
                homeBranch: { id: BRANCH_MAIN, name: 'Main Studio' },
                scheduledShift: '09:00 - 17:00',
                checkInAt: '2026-12-20T09:02:00.000Z',
                checkOutAt: null,
                checkInMethod: 'geofenced_app',
                workedMinutes: 240,
                overtimeMinutes: 0,
                status: 'present',
                isCurrentlyIn: true,
                isLocked: false,
                hasPendingCorrection: false,
              },
            ],
          };
        }
        return {
          date: '2026-12-20',
          total: 2,
          page: 2,
          limit: 15,
          totalPages: 2,
          data: [
            {
              staffId: STAFF_2,
              attendanceId: 'att-2',
              employeeCode: 'EMP-002',
              fullName: 'Noah Barber',
              designation: 'Barber',
              homeBranch: { id: BRANCH_MAIN, name: 'Main Studio' },
              scheduledShift: '10:00 - 18:00',
              checkInAt: '2026-12-20T10:18:00.000Z',
              checkOutAt: null,
              checkInMethod: 'manual',
              workedMinutes: 180,
              overtimeMinutes: 0,
              status: 'late',
              isCurrentlyIn: true,
              isLocked: false,
            },
          ],
        };
      });

    jest
      .spyOn(staffAttendanceApi, 'submitManualAttendance')
      .mockResolvedValue({ success: true, message: 'Recorded' });

    jest.spyOn(staffAttendanceApi, 'fetchMyAttendance').mockResolvedValue({
      staff: {
        id: STAFF_1,
        fullName: 'Ava Stylist',
        employeeCode: 'EMP-001',
        homeBranchId: BRANCH_MAIN,
      },
      today: {
        date: '2026-12-20',
        attendance: null,
        scheduledShift: {
          startTime: '09:00',
          endTime: '17:00',
          breakDurationMinutes: 30,
        },
        isOnLeave: false,
        isHoliday: false,
        isCurrentlyIn: false,
      },
      history: {
        total: 1,
        page: 1,
        limit: 15,
        totalPages: 1,
        data: [
          {
            id: 'att-hist-1',
            staffId: STAFF_1,
            branchId: BRANCH_MAIN,
            attendanceDate: '2026-12-19',
            checkInAt: '2026-12-19T09:00:00.000Z',
            checkOutAt: '2026-12-19T17:15:00.000Z',
            workedMinutes: 495,
            overtimeMinutes: 15,
            status: 'present',
            isLocked: false,
            branch: { id: BRANCH_MAIN, name: 'Main Studio' },
          },
        ],
      },
    });

    jest
      .spyOn(staffAttendanceApi, 'checkInStaff')
      .mockResolvedValue({ success: true, message: 'Checked in!' });

    jest
      .spyOn(staffAttendanceApi, 'punchKiosk')
      .mockResolvedValue({
        action: 'check_in',
        staffName: 'Ava Stylist',
        employeeCode: 'EMP-001',
        message: 'Clocked in at 09:04 AM',
      });

    jest
      .spyOn(staffAttendanceApi, 'submitCorrectionRequest')
      .mockResolvedValue({ success: true, message: 'Correction queued' });

    jest
      .spyOn(staffAttendanceApi, 'fetchMyCorrections')
      .mockResolvedValue({
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 1,
        data: [],
      });

    jest
      .spyOn(staffAttendanceApi, 'fetchPendingCorrections')
      .mockResolvedValue({
        total: 1,
        page: 1,
        limit: 15,
        totalPages: 1,
        data: [
          {
            id: 'corr-1',
            attendanceId: 'att-hist-1',
            staffId: STAFF_1,
            correctionDate: '2026-12-19',
            requestedCheckInAt: '2026-12-19T09:00:00.000Z',
            requestedCheckOutAt: '2026-12-19T18:00:00.000Z',
            reason: 'Forgot badge scan on exit',
            status: 'pending',
            staff: {
              id: STAFF_1,
              fullName: 'Ava Stylist',
              employeeCode: 'EMP-001',
              homeBranch: { id: BRANCH_MAIN, name: 'Main Studio' },
            },
            attendance: {
              checkInAt: '2026-12-19T09:00:00.000Z',
              checkOutAt: '2026-12-19T17:00:00.000Z',
              status: 'present',
            },
          },
        ],
      });

    jest
      .spyOn(staffAttendanceApi, 'approveCorrection')
      .mockResolvedValue({ success: true, message: 'Approved' });

    jest
      .spyOn(staffAttendanceApi, 'fetchPeriodReview')
      .mockResolvedValue({
        branchId: BRANCH_MAIN,
        data: [
          {
            staffId: STAFF_1,
            employeeCode: 'EMP-001',
            fullName: 'Ava Stylist',
            designation: 'Senior Stylist',
            totalRecordedDays: 18,
            presentDays: 17,
            absentDays: 0,
            lateDays: 1,
            halfDays: 0,
            leaveDays: 0,
            holidayDays: 0,
            totalWorkedMinutes: 8160,
            totalWorkedHoursFormatted: '136h 0m',
            totalOvertimeMinutes: 120,
            totalOvertimeHoursFormatted: '2h 0m',
            pendingCorrectionCount: 0,
            isClean: true,
            approvalId: 'appr-1',
            approvalStatus: 'pending',
            isLocked: false,
          },
          {
            staffId: STAFF_2,
            employeeCode: 'EMP-002',
            fullName: 'Noah Barber',
            designation: 'Barber',
            totalRecordedDays: 18,
            presentDays: 18,
            absentDays: 0,
            lateDays: 0,
            halfDays: 0,
            leaveDays: 0,
            holidayDays: 0,
            totalWorkedMinutes: 8640,
            totalWorkedHoursFormatted: '144h 0m',
            totalOvertimeMinutes: 0,
            totalOvertimeHoursFormatted: '0h 0m',
            pendingCorrectionCount: 0,
            isClean: true,
            approvalId: 'appr-2',
            approvalStatus: 'approved',
            isLocked: true,
            approvedBy: 'Olivia Owner',
          },
        ],
      });

    jest
      .spyOn(staffAttendanceApi, 'approvePeriod')
      .mockResolvedValue({ success: true, message: 'Locked' });
    jest
      .spyOn(staffAttendanceApi, 'approveAllClean')
      .mockResolvedValue({ success: true, message: '1 clean record approved' });
    jest
      .spyOn(staffAttendanceApi, 'reopenPeriod')
      .mockResolvedValue({ success: true, message: 'Reopened' });

    jest
      .spyOn(staffAttendanceApi, 'fetchMonthlySummary')
      .mockResolvedValue({
        branchId: BRANCH_MAIN,
        year: 2026,
        month: 12,
        isFinal: false,
        statusLabel: 'Provisional — Pending final period approval',
        totalEmployees: 1,
        data: [
          {
            id: 'sum-1',
            staffId: STAFF_1,
            employeeCode: 'EMP-001',
            fullName: 'Ava Stylist',
            designation: 'Senior Stylist',
            totalWorkingDays: 20,
            year: 2026,
            month: 12,
            totalPresentDays: 18,
            totalAbsentDays: 1,
            totalLateDays: 1,
            totalHalfDays: 0,
            totalLeaveDays: 0,
            totalWorkedMinutes: 8640,
            totalWorkedHoursFormatted: '144h 0m',
            totalOvertimeMinutes: 60,
            totalOvertimeHoursFormatted: '1h 0m',
            isFinal: false,
            generatedAt: '2026-12-20T10:00:00.000Z',
          },
        ],
      });

    jest
      .spyOn(staffAttendanceApi, 'recalculateMonthlySummary')
      .mockResolvedValue({ success: true, message: 'Recalculated' });
    jest
      .spyOn(staffAttendanceApi, 'exportMonthlySummaryCsv')
      .mockResolvedValue('Employee Code,Employee Name\nEMP-001,Ava Stylist');
    jest.spyOn(Share, 'share').mockResolvedValue({
      action: Share.sharedAction,
      activityType: undefined,
    });

    jest
      .spyOn(staffAttendanceApi, 'fetchEffectivePolicy')
      .mockResolvedValue({
        id: 'pol-1',
        lateGraceMinutes: 10,
        earlyExitGraceMinutes: 10,
        halfDayThresholdMinutes: 240,
        overtimeThresholdMinutes: 15,
        overtimeRequiresApproval: true,
        absentCutoffMinutes: 120,
        allowedCheckinMethods: 'geofenced_app,manual,biometric',
        isBranchOverride: true,
        effectiveScope: 'BRANCH_OVERRIDE',
      });
    jest
      .spyOn(staffAttendanceApi, 'saveBranchPolicy')
      .mockResolvedValue({
        id: 'pol-1',
        lateGraceMinutes: 15,
        earlyExitGraceMinutes: 10,
        halfDayThresholdMinutes: 240,
        overtimeThresholdMinutes: 15,
        overtimeRequiresApproval: true,
        absentCutoffMinutes: 120,
        allowedCheckinMethods: 'geofenced_app,manual,biometric',
        isBranchOverride: true,
      });
    jest
      .spyOn(staffAttendanceApi, 'deleteBranchPolicy')
      .mockResolvedValue({ success: true });
  });

  afterEach(() => {
    activeClients.forEach((client) => client.clear());
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC sidebar, tab visibility, Super Admin isolation, and Customer block', async () => {
    await renderWithProviders(<StaffHomeScreen />);
    expect(screen.getByTestId('staff-home-attendance-button')).toBeTruthy();

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.queryByTestId('more-attendance-button')).toBeNull();
    expect(screen.queryByTestId('more-my-attendance-button')).toBeNull();

    await act(async () => {
      seedAuth(frontDeskUser);
    });
    await renderWithProviders(<StaffAttendanceWorkspaceScreen />);
    expect(screen.getByTestId('daily-attendance-tab')).toBeTruthy();
    expect(screen.queryByTestId('attendance-overview-tab')).toBeNull();

    await act(async () => {
      seedAuth(accountantUser);
    });
    await renderWithProviders(<StaffAttendanceWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('attendance-overview-tab')).toBeTruthy();
    });

    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    expect(screen.getByTestId('more-my-attendance-button')).toBeTruthy();
    await renderWithProviders(<StaffAttendanceWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.getByTestId('my-attendance-tab')).toBeTruthy();
    });

    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(<StaffAttendanceWorkspaceScreen />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('renders Overview KPIs, Live roster, and submits Manual Attendance Entry', async () => {
    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="overview" />,
    );

    await waitFor(() => {
      expect(screen.getByText('88%')).toBeTruthy();
      expect(screen.getByTestId(`live-checked-in-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('overview-quick-manual'));
    await waitFor(() => {
      expect(screen.getByTestId('manual-entry-modal')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('manual-staff-select'));
    await waitFor(() => {
      expect(screen.getByText('Ava Stylist (EMP-001)')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Ava Stylist (EMP-001)'));
    await fireEvent.changeText(
      screen.getByTestId('manual-reason-input'),
      'Verified arrival at salon desk',
    );
    await fireEvent.press(screen.getByTestId('manual-entry-submit-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.submitManualAttendance).toHaveBeenCalledWith(
        expect.objectContaining({
          staffId: STAFF_1,
          branchId: BRANCH_MAIN,
          status: 'present',
          reason: 'Verified arrival at salon desk',
        }),
        ORG_ID,
      );
    });
  });

  it('supports Daily Attendance infinite Load More and Correction Request submission', async () => {
    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="daily" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`daily-attendance-row-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('daily-load-more-btn'));
    await waitFor(() => {
      expect(screen.getByTestId(`daily-attendance-row-${STAFF_2}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId(`daily-correct-btn-${STAFF_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('correction-request-modal')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('correction-reason-input'),
      'Forgot to scan out at end of shift',
    );
    await fireEvent.press(screen.getByTestId('correction-submit-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.submitCorrectionRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          attendanceId: 'att-1',
          staffId: STAFF_1,
          reason: 'Forgot to scan out at end of shift',
        }),
        ORG_ID,
      );
    });
  });

  it('performs GPS-verified Clock In on My Attendance and handles unlinked staff state', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });
    jest.spyOn(locationService, 'getCurrentCheckInCoordinates').mockResolvedValue({
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy: 8,
    });

    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="my-attendance" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('my-attendance-punch-btn')).toBeTruthy();
      expect(screen.getByTestId('my-history-row-att-hist-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('my-attendance-punch-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.checkInStaff).toHaveBeenCalledWith(
        {
          branchId: BRANCH_MAIN,
          method: 'geofenced_app',
          latitude: 12.9716,
          longitude: 77.5946,
        },
        ORG_ID,
      );
    });

    jest.spyOn(staffAttendanceApi, 'fetchMyAttendance').mockRejectedValue(
      new SmsApiError({
        statusCode: 404,
        code: 'STAFF_NOT_LINKED',
        message: 'No active employee profile linked',
        isNetworkError: false,
        isTimeoutError: false,
        isAuthError: false,
        isForbidden: false,
        isRateLimited: false,
      }),
    );

    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="my-attendance" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('my-attendance-unlinked')).toBeTruthy();
    });
  });

  it('operates standalone Attendance Kiosk keypad punch end-to-end', async () => {
    await act(async () => {
      seedAuth(frontDeskUser);
    });
    await renderWithProviders(<AttendanceKioskScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('attendance-kiosk-tab')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('kiosk-employee-code-input'),
      'emp-001',
    );
    await fireEvent.press(screen.getByTestId('kiosk-key-1'));
    await fireEvent.press(screen.getByTestId('kiosk-key-2'));
    await fireEvent.press(screen.getByTestId('kiosk-key-3'));
    await fireEvent.press(screen.getByTestId('kiosk-key-4'));
    await fireEvent.press(screen.getByTestId('kiosk-submit-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.punchKiosk).toHaveBeenCalledWith({
        branchId: BRANCH_MAIN,
        employeeCode: 'EMP-001',
        pin: '1234',
      });
      expect(screen.getByTestId('kiosk-last-punch-banner')).toBeTruthy();
    });
  });

  it('approves corrections and manages Pay Period approvals, bulk clean sign-off, and reopen', async () => {
    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="corrections" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('correction-card-corr-1')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('review-correction-btn-corr-1'));
    await waitFor(() => {
      expect(screen.getByTestId('review-correction-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('review-notes-input'),
      'Verified with reception CCTV',
    );
    await fireEvent.press(screen.getByTestId('review-approve-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.approveCorrection).toHaveBeenCalledWith(
        'corr-1',
        { reviewNotes: 'Verified with reception CCTV' },
        ORG_ID,
      );
    });

    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="approvals" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`period-row-${STAFF_1}`)).toBeTruthy();
      expect(screen.getByTestId(`period-row-${STAFF_2}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('bulk-approve-clean-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.approveAllClean).toHaveBeenCalledWith(
        BRANCH_MAIN,
        expect.any(String),
        expect.any(String),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId(`period-approve-btn-${STAFF_1}`));
    await waitFor(() => {
      expect(screen.getByTestId('period-approval-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('period-approval-submit-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.approvePeriod).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: BRANCH_MAIN,
          staffId: STAFF_1,
        }),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId(`period-reopen-btn-${STAFF_2}`));
    await waitFor(() => {
      expect(screen.getByTestId('reopen-period-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('reopen-reason-input'),
      'Late medical note submitted',
    );
    await fireEvent.press(screen.getByTestId('reopen-period-submit-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.reopenPeriod).toHaveBeenCalledWith(
        'appr-2',
        { reason: 'Late medical note submitted' },
        ORG_ID,
      );
    });
  });

  it('recalculates & exports Monthly Reports and updates/reverts Attendance Policy', async () => {
    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="reports" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId(`monthly-report-row-${STAFF_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('reports-recalculate-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.recalculateMonthlySummary).toHaveBeenCalledWith(
        BRANCH_MAIN,
        expect.any(Number),
        expect.any(Number),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId('reports-export-csv-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.exportMonthlySummaryCsv).toHaveBeenCalled();
      expect(Share.share).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('EMP-001,Ava Stylist'),
        }),
      );
    });

    await renderWithProviders(
      <StaffAttendanceWorkspaceScreen initialTab="settings" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('attendance-settings-tab')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('policy-late-grace-input'),
      '15',
    );
    await fireEvent.press(screen.getByTestId('policy-save-branch-btn'));

    await waitFor(() => {
      expect(staffAttendanceApi.saveBranchPolicy).toHaveBeenCalledWith(
        BRANCH_MAIN,
        expect.objectContaining({
          branchId: BRANCH_MAIN,
          lateGraceMinutes: 15,
        }),
        ORG_ID,
      );
    });

    await fireEvent.press(screen.getByTestId('policy-revert-override-btn'));
    await waitFor(() => {
      expect(staffAttendanceApi.deleteBranchPolicy).toHaveBeenCalledWith(
        BRANCH_MAIN,
        ORG_ID,
      );
    });
  });
});
