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
import { SmsApiError } from '@/lib/api/errors';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SmsThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useBranchStore } from '@/store/branchStore';
import {
  AssignLeadModal,
  ConvertLeadModal,
  LeadDetailsScreen,
  LeadsWorkspaceScreen,
  LogFollowUpModal,
  MarkLostModal,
  QuickCaptureLeadModal,
  ReopenLeadModal,
  type DueFollowUpsResponse,
  type LeadDashboardResponse,
  type LeadDetailRecord,
  type LeadKanbanResponse,
  type LeadRecord,
} from '@/features/leads';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: { id?: string } = { id: 'lead-1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'leads'],
  Redirect: () => null,
}));

const ORG_ID = 'org-leads-1';
const BRANCH_ID = 'branch-leads-1';
const BRANCH_OTHER_ID = 'branch-leads-2';
const LEAD_1 = 'lead-1';
const LEAD_LOST = 'lead-lost';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'leads.view',
    'leads.create',
    'leads.update',
    'leads.delete',
    'leads.assign',
    'leads.bulk_assign',
    'leads.followup',
    'leads.convert',
    'leads.mark_lost',
    'leads.reopen',
    'leads.manage',
    'customers.view',
  ],
  effectivePermissions: [],
  organizationId: ORG_ID,
  organizationName: 'Aura Salon',
  organizationLogo: null,
  businessType: null,
  organization: null,
  status: 'active',
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-front-desk',
  displayName: 'Neha Front Desk',
  role: 'FRONT_DESK',
  roleSlug: OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  roles: ['FRONT_DESK'],
  permissions: [
    'leads.view',
    'leads.create',
    'leads.update',
    'leads.assign',
    'leads.followup',
    'leads.convert',
    'leads.mark_lost',
    'leads.reopen',
  ],
};

const serviceStaffUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-stylist',
  displayName: 'Riya Stylist',
  role: 'SERVICE_STAFF',
  roleSlug: OFFICIAL_ROLE_SLUGS.SERVICE_STAFF,
  roles: ['SERVICE_STAFF'],
  permissions: ['appointments.view'],
};

const superAdminUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-sa',
  displayName: 'SaaS Platform Owner',
  role: 'SUPER_ADMIN',
  roleSlug: OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  roles: ['SUPER_ADMIN'],
  organizationId: null,
  organizationName: null,
};

const mockLead1: LeadRecord = {
  id: LEAD_1,
  fullName: 'Meera Kapoor',
  phoneCountryCode: '+91',
  phoneNumber: '9876543210',
  email: 'meera@example.com',
  leadSource: 'walk_in',
  sourceDetail: 'Mall Walk-in',
  status: 'new',
  branchId: BRANCH_ID,
  branch: { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
  interestedServiceId: 'srv-1',
  interestedService: { id: 'srv-1', name: 'Bridal Glow Package' },
  needsContactInfo: false,
  needsReassignment: false,
  nextFollowUpAt: '2026-12-26T10:00:00.000Z',
  activeAssignment: {
    id: 'assign-1',
    staffId: 'stf-1',
    isActive: true,
    isCrossBranch: false,
    assignedAt: '2026-12-20T09:00:00.000Z',
    staff: {
      id: 'stf-1',
      fullName: 'Neha Desk',
      employeeCode: 'EMP-001',
      homeBranchName: 'Indiranagar Flagship',
    },
  },
  createdAt: '2026-12-20T08:00:00.000Z',
};

const mockLeadDetail: LeadDetailRecord = {
  ...mockLead1,
  status: 'qualified',
  permittedTransitions: ['contacted', 'converted', 'lost'],
  activeAssignment: {
    ...mockLead1.activeAssignment!,
    isCrossBranch: true,
  },
  leadFollowUps: [
    {
      id: 'fu-1',
      followUpType: 'call',
      outcome: 'interested',
      notes: 'Requested bridal consultation slot',
      performedAt: '2026-12-21T11:00:00.000Z',
      nextFollowUpAt: '2026-12-26T10:00:00.000Z',
      performedBy: { id: 'u-front-desk', displayName: 'Neha Front Desk' },
    },
  ],
  leadAssignments: [
    {
      id: 'assign-1',
      staffId: 'stf-1',
      isActive: true,
      isCrossBranch: true,
      assignedAt: '2026-12-20T09:00:00.000Z',
      staff: { id: 'stf-1', fullName: 'Neha Desk', employeeCode: 'EMP-001' },
      assignedBy: { id: 'u-owner', displayName: 'Aarav Owner' },
    },
  ],
  leadStatusLogs: [
    {
      id: 'log-1',
      fromStatus: 'new',
      toStatus: 'qualified',
      changedAt: '2026-12-21T11:05:00.000Z',
      changedBy: { id: 'u-front-desk', displayName: 'Neha Front Desk' },
    },
  ],
  customerMatches: {
    exactMatches: [],
    fuzzyPhoneWarnings: [],
  },
};

const mockDashboard: LeadDashboardResponse = {
  totalLeads: 14,
  conversionRate: 21.4,
  needsReassignmentCount: 2,
  needsContactInfoCount: 1,
  leadAutoAssignEnabled: true,
  timezone: 'Asia/Kolkata',
  byStatus: {
    new: 4,
    contacted: 3,
    qualified: 2,
    converted: 3,
    lost: 2,
  },
  dueFollowUps: {
    totalDue: 3,
    overdue: 1,
    dueToday: 2,
  },
  sourceDistribution: [
    { source: 'walk_in', count: 8, percentage: 57 },
    { source: 'social_media', count: 6, percentage: 43 },
  ],
  lostReasonDistribution: [{ reason: 'price', count: 2 }],
  recentLeads: [mockLead1],
};

const mockKanban: LeadKanbanResponse = {
  columns: {
    new: { totalCount: 1, items: [mockLead1] },
    contacted: { totalCount: 0, items: [] },
    qualified: { totalCount: 0, items: [] },
    converted: { totalCount: 0, items: [] },
    lost: { totalCount: 0, items: [] },
  },
};

const mockFollowUps: DueFollowUpsResponse = {
  timezone: 'Asia/Kolkata',
  localDate: '2026-12-24',
  counts: {
    overdue: 1,
    due_today: 2,
    upcoming: 3,
    unscheduled: 1,
  },
  overdue: [
    {
      leadId: LEAD_1,
      fullName: 'Meera Kapoor',
      phoneCountryCode: '+91',
      phoneNumber: '9876543210',
      email: 'meera@example.com',
      status: 'new',
      leadSource: 'walk_in',
      branch: { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
      scheduledAt: '2026-12-23T10:00:00.000Z',
    },
  ],
  due_today: [],
  upcoming: [],
  unscheduled: [],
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

function seedAuth(user: AuthenticatedUser, orgId: string | null = ORG_ID) {
  useAuthStore.setState({
    status: 'AUTHENTICATED',
    user,
    authError: null,
    requiresOnboarding: false,
    requiresProfileLinkVerification: false,
  });
  useBranchStore.setState({
    availableOrganizations: orgId
      ? [{ id: orgId, name: 'Aura Salon', slug: 'aura-salon', businessType: null }]
      : [
          { id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', businessType: null },
          { id: 'org-leads-2', name: 'Velvet Spa', slug: 'velvet-spa', businessType: null },
        ],
    selectedOrganization: orgId
      ? { id: orgId, name: 'Aura Salon', slug: 'aura-salon', businessType: null }
      : null,
    availableBranches: [
      { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
    ],
    selectedBranch: null,
  });
}

function setupDefaultApiMocks() {
  jest.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
    if (url.includes('/leads/dashboard')) return mockDashboard;
    if (url.includes('/leads/kanban')) return mockKanban;
    if (url.includes('/leads/my')) {
      return {
        items: [mockLead1],
        pagination: {
          currentPage: 1,
          pageSize: 10,
          totalRecords: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }
    if (url.includes('/leads/due-followups')) return mockFollowUps;
    if (url.includes('/leads/customer-match')) {
      return {
        exactMatches: [
          {
            id: 'cust-existing-1',
            fullName: 'Meera Existing',
            customerCode: 'CUST-099',
            phoneNumber: '9876543210',
          },
        ],
        fuzzyPhoneWarnings: [],
      };
    }
    if (url.includes('/conversion-preview')) {
      return {
        leadId: LEAD_1,
        customerMatches: {
          exactMatches: [],
          fuzzyPhoneWarnings: [],
        },
      };
    }
    if (url.includes(`/leads/${LEAD_1}`)) {
      return mockLeadDetail;
    }
    if (url === '/leads' || url.startsWith('/leads?')) {
      return {
        items: [mockLead1],
        pagination: {
          currentPage: 1,
          pageSize: 10,
          totalRecords: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }
    if (url.includes('/branches')) {
      return {
        items: [
          { id: BRANCH_ID, name: 'Indiranagar Flagship', code: 'BLR-01' },
          { id: BRANCH_OTHER_ID, name: 'Koramangala Studio', code: 'BLR-02' },
        ],
      };
    }
    if (url.includes('/services')) {
      return {
        items: [{ id: 'srv-1', name: 'Bridal Glow Package' }],
      };
    }
    if (url.includes('/staff/directory')) {
      return {
        items: [
          {
            id: 'stf-1',
            fullName: 'Neha Desk',
            employeeCode: 'EMP-001',
            homeBranchName: 'Indiranagar Flagship',
            branches: [{ branchId: BRANCH_ID }],
          },
          {
            id: 'stf-cross',
            fullName: 'Vikram OtherBranch',
            employeeCode: 'EMP-009',
            homeBranchName: 'Koramangala Studio',
            branches: [{ branchId: BRANCH_OTHER_ID }],
          },
        ],
      };
    }
    return {};
  });

  jest.spyOn(apiClient, 'post').mockResolvedValue(mockLead1);
  jest.spyOn(apiClient, 'patch').mockResolvedValue(mockLeadDetail);
  jest.spyOn(apiClient, 'put').mockResolvedValue({ leadAutoAssignEnabled: false });
  jest.spyOn(apiClient, 'delete').mockResolvedValue({ archived: true });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouteParams = { id: LEAD_1 };
  setupDefaultApiMocks();
});

afterEach(() => {
  for (const qc of createdQueryClients.splice(0)) {
    qc.clear();
  }
  jest.restoreAllMocks();
});

describe('Module 17: Leads Management (Mobile)', () => {
  it('blocks unauthorized roles (SERVICE_STAFF) via RoutePermissionGate', async () => {
    await act(async () => {
      seedAuth(serviceStaffUser);
    });

    await renderWithProviders(<LeadsWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.getByText('Permission Required')).toBeTruthy();
    });
  });

  it('prompts SUPER_ADMIN to pick an organization when none is selected', async () => {
    await act(async () => {
      seedAuth(superAdminUser, null);
    });

    await renderWithProviders(<LeadsWorkspaceScreen />);
    await waitFor(() => {
      expect(screen.getByText('Select an Organization')).toBeTruthy();
    });
  });

  it('renders Leads Dashboard KPIs, attention alerts, and toggles auto-assign for authorized manager', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    await renderWithProviders(<LeadsWorkspaceScreen initialTab="dashboard" />);

    await waitFor(() => {
      expect(screen.getByText('Total Leads')).toBeTruthy();
      expect(screen.getByText('21.4%')).toBeTruthy();
      expect(screen.getByText('2 lead(s) need staff reassignment')).toBeTruthy();
      expect(screen.getByText('1 lead(s) missing contact details')).toBeTruthy();
    });

    const toggle = screen.getByTestId('lead-auto-assign-switch');
    await fireEvent(toggle, 'valueChange', false);

    await waitFor(() => {
      expect(apiClient.put).toHaveBeenCalledWith(
        '/leads/settings',
        { leadAutoAssignEnabled: false },
        expect.any(Object),
      );
    });
  });

  it('disables auto-assign switch when user lacks leads.manage permission (FRONT_DESK)', async () => {
    await act(async () => {
      seedAuth(frontDeskUser);
    });

    await renderWithProviders(<LeadsWorkspaceScreen initialTab="dashboard" />);

    await waitFor(() => {
      expect(screen.getByTestId('lead-auto-assign-switch')).toBeTruthy();
    });
    expect(
      screen.getByText(
        'Managed by Owner or Branch Manager (leads.manage required).',
      ),
    ).toBeTruthy();
  });

  it('switches between All Leads feed & Kanban board, My Leads, and Due Follow-ups buckets', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    await renderWithProviders(<LeadsWorkspaceScreen initialTab="all" />);

    await waitFor(() => {
      expect(screen.getByText('Meera Kapoor')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-view-mode-toggle'));
    await waitFor(() => {
      expect(screen.getByTestId('lead-kanban-board')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('My Leads'));
    await waitFor(() => {
      expect(screen.getByTestId('lead-my-tab')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Follow-ups'));
    await waitFor(() => {
      expect(screen.getByText('Asia/Kolkata')).toBeTruthy();
      expect(screen.getByText('Overdue')).toBeTruthy();
    });
  });

  it('validates QuickCaptureLeadModal contact requirement, shows customer-match warning, and submits lead creation', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    const onClose = jest.fn();
    await renderWithProviders(
      <QuickCaptureLeadModal
        visible
        onClose={onClose}
        orgId={ORG_ID}
        defaultBranchId={BRANCH_ID}
      />,
    );

    await fireEvent.changeText(
      screen.getByTestId('lead-form-fullname'),
      'Ananya Verma',
    );
    await fireEvent.press(screen.getByTestId('lead-quick-capture-submit'));

    await waitFor(() => {
      expect(
        screen.getByText('Provide either a phone number or an email address.'),
      ).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByTestId('lead-form-phone'), '9876543210');

    await waitFor(
      () => {
        expect(screen.getByText('Matching Customer Profile Found')).toBeTruthy();
        expect(screen.getByText('Meera Existing (CUST-099)')).toBeTruthy();
      },
      { timeout: 1500 },
    );

    await fireEvent.press(screen.getByTestId('lead-quick-capture-submit'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        '/leads',
        expect.objectContaining({
          fullName: 'Ananya Verma',
          phoneCountryCode: '+91',
          phoneNumber: '9876543210',
          leadSource: 'walk_in',
        }),
        expect.any(Object),
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('handles AssignLeadModal cross-branch confirmation error from backend', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    jest
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(
        new SmsApiError({
          message: 'Cross-branch assignment confirmation required.',
          statusCode: 400,
          code: 'CROSS_BRANCH_ASSIGNMENT_CONFIRMATION_REQUIRED',
          isNetworkError: false,
          isTimeoutError: false,
          isAuthError: false,
          isForbidden: false,
          isRateLimited: false,
        }),
      )
      .mockResolvedValueOnce(mockLead1);

    const onClose = jest.fn();
    await renderWithProviders(
      <AssignLeadModal visible onClose={onClose} lead={mockLead1} orgId={ORG_ID} />,
    );

    await fireEvent.press(screen.getByTestId('lead-assign-submit'));

    await waitFor(() => {
      expect(screen.getByText('Cross-Branch Assignment')).toBeTruthy();
      expect(screen.getByTestId('lead-assign-confirm-cross-branch')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-assign-confirm-cross-branch'));
    await fireEvent.press(screen.getByTestId('lead-assign-submit'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenLastCalledWith(
        `/leads/${LEAD_1}/assign`,
        {
          staffId: 'stf-1',
          confirmCrossBranch: true,
        },
        expect.any(Object),
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('chains LogFollowUpModal with converted outcome into conversion callback', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
      followUp: { id: 'fu-new' },
      promptConversion: true,
    });

    const onClose = jest.fn();
    const onConversionRequested = jest.fn();
    await renderWithProviders(
      <LogFollowUpModal
        visible
        onClose={onClose}
        lead={mockLead1}
        orgId={ORG_ID}
        onConversionRequested={onConversionRequested}
      />,
    );

    await fireEvent.press(screen.getByTestId('lead-followup-outcome'));
    await waitFor(() => {
      expect(screen.getByText('Converted')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Converted'));

    await waitFor(() => {
      expect(screen.getByText('Ready to Convert')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-log-followup-submit'));

    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/leads/${LEAD_1}/followups`,
        expect.objectContaining({ outcome: 'converted' }),
        expect.any(Object),
      );
      expect(onConversionRequested).toHaveBeenCalledWith(mockLead1);
    });
  });

  it('converts lead to new customer and navigates to customer profile via ConvertLeadModal', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    jest.spyOn(apiClient, 'post').mockResolvedValueOnce({
      customer: {
        id: 'cust-new-77',
        fullName: 'Meera Kapoor',
        customerCode: 'CUST-077',
      },
      linkedExisting: false,
      ingestedFollowUpsCount: 1,
    });

    const onOpenCustomer = jest.fn();
    await renderWithProviders(
      <ConvertLeadModal
        visible
        onClose={jest.fn()}
        lead={mockLead1}
        orgId={ORG_ID}
        onOpenCustomer={onOpenCustomer}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Ready to create a new customer profile/i),
      ).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-convert-submit'));

    await waitFor(() => {
      expect(screen.getByText('Lead Converted!')).toBeTruthy();
      expect(screen.getByTestId('lead-convert-open-customer')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-convert-open-customer'));
    expect(onOpenCustomer).toHaveBeenCalledWith('cust-new-77');
  });

  it('renders MarkLostModal and ReopenLeadModal workflows cleanly', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    const onLostClose = jest.fn();
    await renderWithProviders(
      <MarkLostModal
        visible
        onClose={onLostClose}
        lead={mockLead1}
        orgId={ORG_ID}
      />,
    );

    await fireEvent.press(screen.getByTestId('lead-mark-lost-submit'));
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/leads/${LEAD_1}/mark-lost`,
        expect.objectContaining({ lostReasonCategory: 'price' }),
        expect.any(Object),
      );
    });

    await renderWithProviders(
      <ReopenLeadModal
        visible
        onClose={jest.fn()}
        lead={{ ...mockLead1, id: LEAD_LOST, status: 'lost' }}
        orgId={ORG_ID}
      />,
    );

    const reopenBtns = screen.getAllByText('Reopen Lead');
    const reopenAction = reopenBtns[reopenBtns.length - 1];
    if (reopenAction) {
      await fireEvent.press(reopenAction);
    }
    await waitFor(() => {
      expect(apiClient.post).toHaveBeenCalledWith(
        `/leads/${LEAD_LOST}/reopen`,
        expect.any(Object),
        expect.any(Object),
      );
    });
  });

  it('renders LeadDetailsScreen tabs (Overview, Follow-ups, Assignments, Status Log) and archives lead with destructive confirmation', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });

    await renderWithProviders(<LeadDetailsScreen />);

    await waitFor(() => {
      expect(screen.getByTestId('lead-details-screen')).toBeTruthy();
      expect(screen.getByText('Overview & Contact')).toBeTruthy();
      expect(screen.getByText('Cross-Branch')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Follow-ups'));
    await waitFor(() => {
      expect(
        screen.getByText('Requested bridal consultation slot'),
      ).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Assignments'));
    await waitFor(() => {
      expect(screen.getByText('Active')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Status Log'));
    await waitFor(() => {
      expect(screen.getByText('New → Qualified')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('lead-detail-archive-btn'));
    await waitFor(() => {
      expect(screen.getAllByText('Archive Lead').length).toBeGreaterThanOrEqual(2);
    });

    const archiveButtons = screen.getAllByText('Archive Lead');
    const confirmArchive = archiveButtons[archiveButtons.length - 1];
    if (confirmArchive) {
      await fireEvent.press(confirmArchive);
    }

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith(
        `/leads/${LEAD_1}`,
        expect.any(Object),
      );
    });
  });
});
