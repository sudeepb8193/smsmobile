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
import {
  AppointmentPolicyModal,
  AppointmentsWorkspaceScreen,
  CancelAppointmentModal,
  CreateAppointmentModal,
  MyAppointmentsScreen,
  NoShowAppointmentModal,
  PortalAppointmentsScreen,
  RescheduleAppointmentModal,
  formatDurationLabel,
  formatMoney,
  validateNumericPolicyField,
  type AppointmentPolicies,
  type AppointmentRecord,
  type AppointmentSummary,
  type AvailabilitySlotsResult,
  type BookingCustomerOption,
  type BookingServiceOption,
} from '@/features/appointments';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => ({}),
  useSegments: () => ['(staff)', 'appointments'],
  Redirect: () => null,
}));

const ORG_ID = 'org-apt-1';
const BRANCH_ID = 'branch-apt-1';
const CUST_ID = 'cust-apt-1';
const SVC_ID = 'svc-apt-1';
const STAFF_ID = 'staff-apt-1';
const APT_ID = 'apt-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner',
  email: 'owner@aurasalon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'appointments.view',
    'appointments.create',
    'appointments.update',
    'appointments.check_in',
    'appointments.reschedule',
    'appointments.cancel',
    'appointments.no_show',
    'appointments.waive_fee',
    'appointments.manage',
    'appointments.view_own',
    'customers.view',
    'customers.create',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: 'salon',
  organization: { id: ORG_ID, name: 'Aura Salon' },
  status: 'active',
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-stylist',
  email: 'sarah@aurasalon.in',
  displayName: 'Sarah Reddy',
  role: 'SERVICE_STAFF',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: ['SERVICE_STAFF'],
  permissions: ['appointments.view_own', 'appointments.update'],
};

const accountantUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-accountant',
  email: 'accounts@aurasalon.in',
  displayName: 'Kiran Accounts',
  role: 'ACCOUNTANT',
  roleSlug: OFFICIAL_ROLE_SLUGS.ACCOUNTANT,
  roles: ['ACCOUNTANT'],
  permissions: ['billing.view'],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-customer',
  email: 'priya@customer.in',
  displayName: 'Priya Sharma',
  role: 'CUSTOMER',
  roleSlug: OFFICIAL_ROLE_SLUGS.CUSTOMER,
  roles: ['CUSTOMER'],
  permissions: [
    'appointments.view_own',
    'appointments.create',
    'appointments.reschedule',
    'appointments.cancel',
  ],
};

const mockAppointment: AppointmentRecord = {
  id: APT_ID,
  organizationId: ORG_ID,
  branchId: BRANCH_ID,
  customerId: CUST_ID,
  appointmentCode: 'APT-2026-0001',
  appointmentDate: '2026-12-30',
  startTimeLocal: '10:00',
  endTimeLocal: '10:45',
  totalDurationMinutes: 45,
  totalAmount: 1200,
  status: 'confirmed',
  bookingSource: 'staff_booked',
  notes: 'Sensitive scalp',
  isEarlyCheckIn: false,
  needsResourceReassignment: false,
  createdAt: '2026-12-29T10:00:00.000Z',
  customer: {
    id: CUST_ID,
    customerCode: 'CUST-001',
    fullName: 'Priya Sharma',
    phoneNumber: '9876543210',
    email: 'priya@customer.in',
  },
  branch: {
    id: BRANCH_ID,
    name: 'Indiranagar Flagship',
    code: 'BLR-01',
  },
  services: [
    {
      id: 'line-1',
      serviceId: SVC_ID,
      serviceName: 'Luxury Haircut',
      staffId: STAFF_ID,
      staff: {
        id: STAFF_ID,
        fullName: 'Sarah Reddy',
        primaryDesignation: 'Senior Stylist',
      },
      sequenceOrder: 1,
      status: 'scheduled',
      startTimeLocal: '10:00',
      endTimeLocal: '10:45',
      durationMinutesSnapshot: 45,
      priceSnapshot: 1200,
      lineTotalAmount: 1200,
      addons: [],
      resourceBookings: [
        {
          id: 'rb-1',
          resourceId: 'res-1',
          resourceLabel: 'Styling Chair #1',
        },
      ],
    },
  ],
  noShowRisk: {
    recentNoShowCount: 0,
    windowDays: 90,
    threshold: 2,
    hasNoShowRisk: false,
  },
  statusLogs: [
    {
      id: 'log-1',
      fromStatus: null,
      toStatus: 'confirmed',
      note: 'Auto-confirmed upon booking',
      changedAt: '2026-12-29T10:00:00.000Z',
      changedBy: { id: 'u-owner', displayName: 'Aarav Owner' },
    },
  ],
  rescheduleLogs: [],
  cancellation: null,
};

const mockSummary: AppointmentSummary = {
  total: 12,
  today: 4,
  upcoming: 6,
  pending: 1,
  confirmed: 5,
  checked_in: 1,
  in_progress: 1,
  completed: 3,
  cancelled: 1,
  no_show: 0,
  needsResourceReassignment: 0,
};

const mockPolicies: AppointmentPolicies = {
  organizationId: ORG_ID,
  currencyCode: 'INR',
  appointmentConfirmationMode: 'auto',
  noShowRiskWindowDays: 90,
  noShowRiskThreshold: 2,
  branchPolicy: {
    branchId: BRANCH_ID,
    onlineBookingEnabled: true,
    minBookingLeadMinutes: 30,
    maxBookingAdvanceDays: 60,
    rescheduleCutoffMinutes: 120,
    cancellationCutoffMinutes: 120,
    cancellationFeeAmount: 200,
    noShowGracePeriodMinutes: 15,
    noShowFeeAmount: 300,
    cancellationPolicyText: 'Cancel at least 2 hours prior to avoid fee.',
  },
};

const mockCustomers: BookingCustomerOption[] = [
  {
    id: CUST_ID,
    customerCode: 'CUST-001',
    fullName: 'Priya Sharma',
    phoneNumber: '9876543210',
    email: 'priya@customer.in',
    status: 'active',
    isBlocked: false,
    noShowRisk: null,
  },
];

const mockServices: BookingServiceOption[] = [
  {
    id: SVC_ID,
    name: 'Luxury Haircut',
    basePriceAmount: 1200,
    baseDurationMinutes: 45,
    effectivePriceAmount: 1200,
    effectiveDurationMinutes: 45,
    onlineBookingEnabled: true,
    requiredResources: [],
  },
];

const mockAvailability: AvailabilitySlotsResult = {
  timezone: 'Asia/Kolkata',
  currencyCode: 'INR',
  estimatedTotalAmount: 1200,
  onlineBookingPaused: false,
  slots: [
    {
      startTime: '10:00',
      endTime: '10:45',
      totalDurationMinutes: 45,
      lineItems: [
        {
          sequenceOrder: 1,
          serviceId: SVC_ID,
          serviceName: 'Luxury Haircut',
          staffId: STAFF_ID,
          staffName: 'Sarah Reddy',
          startTime: '10:00',
          endTime: '10:45',
          resources: [{ resourceId: 'res-1', resourceLabel: 'Styling Chair #1' }],
        },
      ],
    },
    {
      startTime: '14:30',
      endTime: '15:15',
      totalDurationMinutes: 45,
      lineItems: [
        {
          sequenceOrder: 1,
          serviceId: SVC_ID,
          serviceName: 'Luxury Haircut',
          staffId: STAFF_ID,
          staffName: 'Sarah Reddy',
          startTime: '14:30',
          endTime: '15:15',
        },
      ],
    },
  ],
};

const createdQueryClients: QueryClient[] = [];

function createTestClient() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
  createdQueryClients.push(qc);
  return qc;
}

function renderWithProviders(ui: ReactNode) {
  const qc = createTestClient();
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 44, left: 0, right: 0, bottom: 34 },
      }}
    >
      <QueryClientProvider client={qc}>
        <SmsThemeProvider>{ui}</SmsThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

function seedAuth(user: AuthenticatedUser) {
  useAuthStore.setState({
    status: 'AUTHENTICATED',
    user,
    authError: null,
    requiresOnboarding: false,
    requiresProfileLinkVerification: false,
  });
  useBranchStore.setState({
    availableOrganizations: [{ id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', businessType: 'salon' }],
    selectedOrganization: { id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', businessType: 'salon' },
    availableBranches: [{ id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' }],
    selectedBranch: { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
  });
}

function setupDefaultApiMocks() {
  jest.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
    if (url.includes('/appointments/summary')) return mockSummary;
    if (url.includes('/appointments/policies')) return mockPolicies;
    if (url.includes('/appointments/my')) {
      return {
        items: [mockAppointment],
        pagination: {
          currentPage: 1,
          pageSize: 12,
          totalRecords: 1,
          totalPages: 1,
        },
      };
    }
    if (url.includes('/portal/appointments/booking-context/branches')) {
      return [{ id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01', onlineBookingEnabled: true }];
    }
    if (url.includes('/portal/appointments')) {
      return {
        items: [mockAppointment],
        pagination: {
          currentPage: 1,
          pageSize: 10,
          totalRecords: 1,
          totalPages: 1,
        },
      };
    }
    if (url.includes('/appointments/booking-context/customers')) return mockCustomers;
    if (url.includes('/appointments/booking-context/services')) return mockServices;
    if (url.includes('/appointments/booking-context/staff')) {
      return [
        {
          id: STAFF_ID,
          fullName: 'Sarah Reddy',
          primaryDesignation: 'Senior Stylist',
          effectiveDurationMinutes: 45,
        },
      ];
    }
    if (url.includes('/appointments/booking-context/addons')) return [];
    if (url.includes('/appointments/booking-context/resources')) {
      return { requiresResource: false, resources: [] };
    }
    if (url.includes('/appointments/booking-context/branches')) {
      return [{ id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01', onlineBookingEnabled: true }];
    }
    if (url.includes(`/appointments/${APT_ID}`)) return mockAppointment;
    if (url.includes('/appointments')) {
      return {
        items: [mockAppointment],
        pagination: {
          currentPage: 1,
          pageSize: 12,
          totalRecords: 1,
          totalPages: 1,
        },
      };
    }
    if (url.includes('/branches')) {
      return { items: [{ id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01', onlineBookingEnabled: true }] };
    }
    if (url.includes('/staff')) {
      return { items: [{ id: STAFF_ID, fullName: 'Sarah Reddy' }] };
    }
    if (url.includes('/services')) {
      return { items: [{ id: SVC_ID, name: 'Luxury Haircut' }] };
    }
    return {};
  });

  jest.spyOn(apiClient, 'post').mockImplementation(async (url: string) => {
    if (url.includes('/availability/slots')) return mockAvailability;
    return mockAppointment;
  });

  jest.spyOn(apiClient, 'put').mockResolvedValue(mockPolicies);
  jest.spyOn(apiClient, 'patch').mockResolvedValue(mockAppointment);
}

describe('Module 18 — Mobile Appointments Parity Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupDefaultApiMocks();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await act(async () => {
      createdQueryClients.forEach((qc) => qc.clear());
      createdQueryClients.length = 0;
    });
  });

  it('validates numeric policy text fields with strict bounds and formats money/duration', () => {
    expect(validateNumericPolicyField('noShowGracePeriodMinutes', '15')).toBe('');
    expect(validateNumericPolicyField('noShowGracePeriodMinutes', 'abc')).toContain('Only');
    expect(validateNumericPolicyField('noShowGracePeriodMinutes', '0')).toContain('between 1 and 1440');
    expect(validateNumericPolicyField('noShowFeeAmount', '250.50')).toBe('');
    expect(validateNumericPolicyField('noShowFeeAmount', '25.999')).toContain('Only valid numbers');
    expect(formatDurationLabel(95)).toBe('1h 35m');
    expect(formatMoney(1200, 'INR')).toContain('1,200');
  });

  it('renders AppointmentsWorkspaceScreen for OWNER, toggles List & Grid views, and blocks ACCOUNTANT', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    await renderWithProviders(<AppointmentsWorkspaceScreen />);

    await waitFor(() => {
      expect(screen.getByText('APT-2026-0001')).toBeTruthy();
      expect(screen.getByText('Priya Sharma')).toBeTruthy();
      expect(screen.getByText('Policies')).toBeTruthy();
      expect(screen.getByText('Book')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('Grid View'));
    await waitFor(() => {
      expect(screen.getByText('Luxury Haircut')).toBeTruthy();
    });

    await act(async () => {
      seedAuth(accountantUser);
    });

    await renderWithProviders(<AppointmentsWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.queryByText('Policies')).toBeNull();
    });
  });

  it('renders MyAppointmentsScreen for SERVICE_STAFF and opens appointment details with history tabs', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });

    await renderWithProviders(<MyAppointmentsScreen />);

    await waitFor(() => {
      expect(screen.getByText('My Appointments')).toBeTruthy();
      expect(screen.getByText('APT-2026-0001')).toBeTruthy();
    });

    await fireEvent.press(screen.getByLabelText('View'));

    await waitFor(() => {
      expect(screen.getByText('Service Timeline & Resource Allocation')).toBeTruthy();
      expect(screen.getByText('Status History')).toBeTruthy();
      expect(screen.getByText('Reschedule History')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Status History'));
    await waitFor(() => {
      expect(screen.getByText('Auto-confirmed upon booking')).toBeTruthy();
    });
  });

  it('renders PortalAppointmentsScreen for CUSTOMER and blocks staff users via PortalCustomerOnlyGate', async () => {
    await act(async () => {
      seedAuth(customerUser);
    });

    await renderWithProviders(<PortalAppointmentsScreen />);

    await waitFor(() => {
      expect(screen.getByText('My Appointments')).toBeTruthy();
      expect(screen.getByText('Upcoming Visits')).toBeTruthy();
      expect(screen.getByText('APT-2026-0001')).toBeTruthy();
    });

    await act(async () => {
      seedAuth(serviceStaffUser);
    });

    await renderWithProviders(<PortalAppointmentsScreen />);
    await waitFor(() => {
      expect(screen.queryByText('Upcoming Visits')).toBeNull();
    });
  });

  it('loads latest 5 customers & services by default, searches server-side, updates live Booking Preview, and creates appointment', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    const onClose = jest.fn();
    await renderWithProviders(
      <CreateAppointmentModal
        visible
        onClose={onClose}
        orgId={ORG_ID}
        defaultBranchId={BRANCH_ID}
      />,
    );

    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/appointments\/booking-context\/customers.*limit=5/),
        expect.any(Object),
      );
      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/appointments\/booking-context\/services.*limit=5/),
        expect.any(Object),
      );
    });

    // Open Customer dropdown & verify searchable latest-5 -> limit=15 search
    await fireEvent.press(
      screen.getByText('Select customer (latest 5 shown) or search...'),
    );
    await waitFor(() => {
      expect(screen.getByText('Priya Sharma')).toBeTruthy();
    });
    const custSearchInput = screen.getByPlaceholderText(
      'Search customer by name, phone, email, or code...',
    );
    await fireEvent.changeText(custSearchInput, 'Priya');
    await waitFor(() => {
      expect(apiClient.get).toHaveBeenCalledWith(
        expect.stringMatching(/\/appointments\/booking-context\/customers.*search=Priya.*limit=15/),
        expect.any(Object),
      );
    });
    await fireEvent.press(screen.getByText('Priya Sharma'));

    // Open Services multi-select dropdown & choose Luxury Haircut
    await fireEvent.press(
      screen.getByText('Select services (latest 5 shown) or search...'),
    );
    await waitFor(() => {
      expect(screen.getByText('Luxury Haircut')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Luxury Haircut'));
    await fireEvent.press(screen.getByText('Done (1 selected)'));

    // Wait for centralized availability slots & select 10:00 slot
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/appointments/availability/slots',
        expect.objectContaining({
          branchId: BRANCH_ID,
          services: expect.arrayContaining([
            expect.objectContaining({ serviceId: SVC_ID }),
          ]),
        }),
        expect.any(Object),
      );
      expect(screen.getByText('10:00')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('10:00'));

    await waitFor(() => {
      expect(screen.getByText('Booking Preview')).toBeTruthy();
      expect(screen.getByText('Ready to Confirm')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Confirm Booking'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/appointments',
        expect.objectContaining({
          branchId: BRANCH_ID,
          customerId: CUST_ID,
          startTime: '10:00',
          bookingSource: 'staff_booked',
        }),
        expect.any(Object),
      );
    });
  });

  it('enforces JS numeric validation in AppointmentPolicyModal and saves valid policy updates', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    await renderWithProviders(
      <AppointmentPolicyModal visible onClose={jest.fn()} branchId={BRANCH_ID} orgId={ORG_ID} />,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('15')).toBeTruthy();
    });

    const graceInput = screen.getByDisplayValue('15');
    await fireEvent.changeText(graceInput, 'abc');
    await waitFor(() => {
      expect(screen.getByText('Only numbers (0-9) are allowed')).toBeTruthy();
    });

    await fireEvent.changeText(graceInput, '20');
    await fireEvent.press(screen.getByText('Save Policies'));

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/appointments/policies',
        expect.objectContaining({
          branchId: BRANCH_ID,
          noShowGracePeriodMinutes: 20,
        }),
        expect.any(Object),
      );
    });
  });

  it('executes Reschedule (with cutoff override reason), Cancellation (with waiver), and No-Show modals', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    // 1. Reschedule
    await renderWithProviders(
      <RescheduleAppointmentModal
        visible
        onClose={jest.fn()}
        appointment={mockAppointment}
        orgId={ORG_ID}
        canOverrideCutoff
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('14:30')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('14:30'));
    await fireEvent.changeText(
      screen.getByPlaceholderText('e.g. Customer requested a later time slot...'),
      'Client running late',
    );
    await fireEvent.press(screen.getByText('Confirm Reschedule'));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/appointments/${APT_ID}/reschedule`,
        expect.objectContaining({
          newStartTime: '14:30',
          reason: 'Client running late',
        }),
        expect.any(Object),
      );
    });

    // 2. Cancel
    await renderWithProviders(
      <CancelAppointmentModal
        visible
        onClose={jest.fn()}
        appointment={mockAppointment}
        orgId={ORG_ID}
        canWaiveFee
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Confirm Cancellation')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Confirm Cancellation'));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/appointments/${APT_ID}/cancel`,
        expect.objectContaining({
          cancellationReason: 'customer_request',
        }),
        expect.any(Object),
      );
    });

    // 3. No-Show
    await renderWithProviders(
      <NoShowAppointmentModal
        visible
        onClose={jest.fn()}
        appointment={mockAppointment}
        orgId={ORG_ID}
        canWaiveFee
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Confirm No-Show')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Confirm No-Show'));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/appointments/${APT_ID}/no-show`,
        expect.any(Object),
        expect.any(Object),
      );
    });
  });
});
