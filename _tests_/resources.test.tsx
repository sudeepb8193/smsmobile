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
import { StaffMoreScreen } from '@/features/staff';
import {
  ResourceDetailScreen,
  ResourcesWorkspaceScreen,
  resourcesApi,
  type BranchResourcesAvailabilityResponse,
  type ResourceBlockRecord,
  type ResourceDetailRecord,
  type ResourceMaintenanceLogRecord,
  type ResourceOverviewResponse,
  type ResourceRecord,
  type ResourceTypeDetailRecord,
  type ResourceTypeRecord,
} from '@/features/resources';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
let mockRouteParams: { id?: string } = { id: 'res-1' };

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  }),
  useLocalSearchParams: () => mockRouteParams,
  useSegments: () => ['(staff)', 'resources'],
  Redirect: () => null,
}));

const ORG_ID = 'org-res-1';
const BRANCH_MAIN = 'branch-main-1';
const TYPE_CHAIR = 'rt-chair-1';
const RES_1 = 'res-1';
const BLK_1 = 'blk-1';
const MAINT_1 = 'maint-1';

const ownerUser: AuthenticatedUser = {
  id: 'u-owner-1',
  email: 'owner@salon.in',
  displayName: 'Aarav Owner',
  role: 'OWNER',
  roleSlug: OFFICIAL_ROLE_SLUGS.OWNER,
  roles: ['OWNER'],
  permissions: [
    'resource.view',
    'resource.create',
    'resource.edit',
    'resource.delete',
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
  id: 'u-sa-1',
  email: 'sa@platform.io',
  displayName: 'Platform Admin',
  role: 'SUPER_ADMIN',
  roleSlug: OFFICIAL_ROLE_SLUGS.SUPER_ADMIN,
  roles: ['SUPER_ADMIN'],
  permissions: ['organizations.view', 'resource.view', 'resource.create'],
};

const frontDeskUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-fd-1',
  email: 'fd@salon.in',
  displayName: 'Riya Front Desk',
  role: 'FRONT_DESK',
  roleSlug: OFFICIAL_ROLE_SLUGS.FRONT_DESK,
  roles: ['FRONT_DESK'],
  permissions: ['resource.view'],
};

const customerUser: AuthenticatedUser = {
  ...ownerUser,
  id: 'u-cust-1',
  email: 'priya@client.in',
  displayName: 'Priya Client',
  role: 'CUSTOMER',
  roleSlug: OFFICIAL_ROLE_SLUGS.CUSTOMER,
  roles: ['CUSTOMER'],
  permissions: ['service_packages.customer_view'],
};

const mockTypeChair: ResourceTypeRecord = {
  id: TYPE_CHAIR,
  organizationId: ORG_ID,
  name: 'Styling Chair',
  category: 'chair',
  description: 'Standard salon chair station',
  iconKey: 'armchair',
  status: 'active',
  physicalResourceCount: 2,
  serviceMappingCount: 3,
};

const mockTypeDetail: ResourceTypeDetailRecord = {
  ...mockTypeChair,
  physicalResources: [
    {
      id: RES_1,
      label: 'Chair 1',
      capacity: 1,
      status: 'active',
      branch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN' },
    },
  ],
  serviceMappings: [
    {
      id: 'sm-1',
      quantityRequired: 1,
      requirementLevel: 'required',
      service: { id: 'svc-1', name: 'Haircut', status: 'active' },
    },
  ],
};

const mockResource1: ResourceRecord = {
  id: RES_1,
  organizationId: ORG_ID,
  branchId: BRANCH_MAIN,
  resourceTypeId: TYPE_CHAIR,
  label: 'Chair 1',
  capacity: 1,
  status: 'active',
  notes: 'Window station',
  branch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN' },
  resourceType: {
    id: TYPE_CHAIR,
    name: 'Styling Chair',
    category: 'chair',
    iconKey: 'armchair',
    status: 'active',
  },
};

const mockBlock1: ResourceBlockRecord = {
  id: BLK_1,
  resourceId: RES_1,
  branchId: BRANCH_MAIN,
  blockDate: '2026-12-25',
  startTime: '13:00',
  endTime: '14:00',
  reasonCategory: 'cleaning',
  note: 'Deep sanitization',
  isRecurring: false,
  recurrenceEndDate: null,
  isOngoing: false,
  resource: {
    id: RES_1,
    label: 'Chair 1',
    resourceType: { id: TYPE_CHAIR, name: 'Styling Chair', category: 'chair' },
  },
  branch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN' },
};

const mockMaint1: ResourceMaintenanceLogRecord = {
  id: MAINT_1,
  resourceId: RES_1,
  maintenanceType: 'breakdown',
  reportedIssue: 'Hydraulic pump leak',
  startDate: '2026-12-22',
  endDate: null,
  costAmount: 1500,
  vendorName: 'Apex Salon Tech',
  status: 'open',
  resource: {
    id: RES_1,
    label: 'Chair 1',
    status: 'under_maintenance',
    branch: { id: BRANCH_MAIN, name: 'Flagship Studio', code: 'MAIN' },
    resourceType: { id: TYPE_CHAIR, name: 'Styling Chair' },
  },
};

const mockOverview: ResourceOverviewResponse = {
  kpis: {
    totalResourceTypes: 4,
    activeResourceTypes: 4,
    totalResources: 6,
    activeResources: 5,
    underMaintenanceResources: 1,
    retiredResources: 0,
    blockedTodayCount: 1,
    openMaintenanceCount: 1,
    totalMaintenanceSpend: 1500,
  },
  distributionByType: [
    {
      resourceTypeId: TYPE_CHAIR,
      name: 'Styling Chair',
      category: 'chair',
      iconKey: 'armchair',
      count: 6,
    },
  ],
  upcomingBlocks: [mockBlock1],
  recentMaintenance: [mockMaint1],
};

const mockAvailability: BranchResourcesAvailabilityResponse = {
  branchId: BRANCH_MAIN,
  date: '2026-12-22',
  isOpen: true,
  holidayName: null,
  operatingHours: { start: '09:00', end: '12:00' },
  resources: [
    {
      id: RES_1,
      label: 'Chair 1',
      status: 'active',
      capacity: 1,
      resourceType: {
        id: TYPE_CHAIR,
        name: 'Styling Chair',
        category: 'chair',
        iconKey: 'armchair',
      },
      blockedWindows: [
        {
          id: BLK_1,
          start: '10:00',
          end: '11:00',
          reasonCategory: 'cleaning',
          note: 'Sanitize',
          isRecurring: false,
        },
      ],
    },
  ],
};

const mockResourceDetail: ResourceDetailRecord = {
  ...mockResource1,
  maintenanceLogs: [mockMaint1],
  blockedTimes: [mockBlock1],
  totalMaintenanceCost: 1500,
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
    selectedBranch: {
      id: BRANCH_MAIN,
      name: 'Flagship Studio',
      code: 'MAIN',
      status: 'active',
    },
    availableOrganizations: [
      { id: ORG_ID, name: 'Aura Salon', slug: 'aura-salon', status: 'active' },
    ],
    availableBranches: [
      {
        id: BRANCH_MAIN,
        organizationId: ORG_ID,
        name: 'Flagship Studio',
        code: 'MAIN',
        status: 'active',
      },
    ],
  });
}

describe('Module 14 — Resource Management Mobile Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { id: RES_1 };
    seedAuth(ownerUser);

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      items: [
        {
          id: BRANCH_MAIN,
          name: 'Flagship Studio',
          code: 'MAIN',
          status: 'active',
        },
      ],
      meta: { total: 1, page: 1, limit: 25, totalPages: 1 },
    } as never);

    jest
      .spyOn(resourcesApi, 'fetchResourceOverview')
      .mockResolvedValue(mockOverview);
    jest.spyOn(resourcesApi, 'fetchResourceTypes').mockResolvedValue({
      items: [mockTypeChair],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });
    jest
      .spyOn(resourcesApi, 'fetchResourceTypeById')
      .mockResolvedValue(mockTypeDetail);
    jest.spyOn(resourcesApi, 'fetchResources').mockResolvedValue({
      items: [mockResource1],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      summary: { active: 1, under_maintenance: 0, retired: 0, total: 1 },
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });
    jest
      .spyOn(resourcesApi, 'fetchResourceById')
      .mockResolvedValue(mockResourceDetail);
    jest
      .spyOn(resourcesApi, 'fetchBranchResourcesAvailability')
      .mockResolvedValue(mockAvailability);
    jest.spyOn(resourcesApi, 'fetchResourceBlocks').mockResolvedValue({
      items: [mockBlock1],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });
    jest.spyOn(resourcesApi, 'fetchMaintenanceLogs').mockResolvedValue({
      items: [mockMaint1],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      totalCost: 1500,
      pagination: { hasNextPage: false, hasPreviousPage: false },
    });
    jest
      .spyOn(resourcesApi, 'fetchResourceMaintenanceHistory')
      .mockResolvedValue({
        items: [mockMaint1],
        total: 1,
        page: 1,
        limit: 25,
        totalPages: 1,
        totalCost: 1500,
        pagination: { hasNextPage: false, hasPreviousPage: false },
      });
  });

  afterEach(() => {
    for (const qc of activeClients) {
      qc.clear();
    }
    activeClients.length = 0;
    jest.restoreAllMocks();
  });

  it('enforces RBAC on StaffMoreScreen, Maintenance routes, and Front Desk visibility', async () => {
    await act(async () => {
      seedAuth(ownerUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-resources-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/resources');

    await act(async () => {
      seedAuth(superAdminUser);
    });
    await renderWithProviders(<StaffMoreScreen />);
    await fireEvent.press(screen.getByTestId('more-sa-resources-button'));
    expect(mockPush).toHaveBeenCalledWith('/(staff)/resources');

    // Front Desk cannot access Maintenance History route or spend metrics
    await act(async () => {
      seedAuth(frontDeskUser);
    });
    await renderWithProviders(
      <ResourcesWorkspaceScreen initialTab="maintenance" />,
    );
    expect(screen.getByText('Permission Required')).toBeTruthy();

    await renderWithProviders(<ResourcesWorkspaceScreen initialTab="types" />);
    await waitFor(() => {
      expect(screen.getByTestId('resource-types-readonly-notice')).toBeTruthy();
    });

    // Customer denied completely
    await act(async () => {
      seedAuth(customerUser);
    });
    await renderWithProviders(<ResourcesWorkspaceScreen initialTab="overview" />);
    expect(screen.getByText('Permission Required')).toBeTruthy();
  });

  it('renders Overview KPIs and supports Bulk Create Resource modal from Overview', async () => {
    const bulkSpy = jest
      .spyOn(resourcesApi, 'bulkCreateResources')
      .mockResolvedValue({ count: 3, message: '3 resource(s) created' });

    await renderWithProviders(<ResourcesWorkspaceScreen initialTab="overview" />);

    await waitFor(() => {
      expect(screen.getByTestId('resource-overview-tab')).toBeTruthy();
      expect(screen.getByTestId('overview-maint-spend-card')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('overview-bulk-add-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('bulk-resource-modal')).toBeTruthy();
      expect(screen.getByTestId('bulk-labels-preview')).toBeTruthy();
    });

    await fireEvent.changeText(
      screen.getByTestId('bulk-starting-label-input'),
      'Spa Bed',
    );
    await fireEvent.changeText(screen.getByTestId('bulk-quantity-input'), '3');
    await fireEvent.press(screen.getByTestId('bulk-resource-submit-btn'));

    await waitFor(() => {
      expect(bulkSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceTypeId: TYPE_CHAIR,
          branchId: BRANCH_MAIN,
          startingLabel: 'Spa Bed',
          quantity: 3,
          startNumber: 1,
          capacity: 1,
        }),
        ORG_ID,
      );
    });
  });

  it('supports Resource Types infinite scroll, create modal with icon picker, detail modal, and delete', async () => {
    const createTypeSpy = jest
      .spyOn(resourcesApi, 'createResourceType')
      .mockResolvedValue({ ...mockTypeChair, id: 'rt-new-2', name: 'Laser' });
    const deleteTypeSpy = jest
      .spyOn(resourcesApi, 'deleteResourceType')
      .mockResolvedValue({ success: true });

    await renderWithProviders(<ResourcesWorkspaceScreen initialTab="types" />);

    await waitFor(() => {
      expect(screen.getByTestId(`resource-type-card-${TYPE_CHAIR}`)).toBeTruthy();
    });

    // Open Create Type Modal
    await fireEvent.press(screen.getByTestId('add-resource-type-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('resource-type-modal')).toBeTruthy();
    });
    await fireEvent.changeText(
      screen.getByTestId('resource-type-name-input'),
      'Laser Pod',
    );
    await fireEvent.press(screen.getByTestId('resource-icon-opt-cpu'));
    await fireEvent.press(screen.getByTestId('resource-type-submit-btn'));

    await waitFor(() => {
      expect(createTypeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Laser Pod',
          iconKey: 'cpu',
          status: 'active',
        }),
        ORG_ID,
      );
    });

    // Open Action Sheet -> View Details
    await fireEvent.press(screen.getByTestId(`resource-type-actions-${TYPE_CHAIR}`));
    await fireEvent.press(screen.getByTestId('resource-action-view'));
    await waitFor(() => {
      expect(screen.getByTestId('resource-type-detail-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Close'));

    // Open Action Sheet -> Delete
    await fireEvent.press(screen.getByTestId(`resource-type-actions-${TYPE_CHAIR}`));
    await fireEvent.press(screen.getByTestId('resource-action-delete'));
    await waitFor(() => {
      expect(screen.getByTestId('delete-resource-type-dialog')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Delete'));
    await waitFor(() => {
      expect(deleteTypeSpy).toHaveBeenCalledWith(TYPE_CHAIR, ORG_ID);
    });
  });

  it('supports Resources infinite scroll, Availability timeline blocking, and Detail Retire/Maintenance workflows', async () => {
    const statusSpy = jest
      .spyOn(resourcesApi, 'updateResourceStatus')
      .mockRejectedValueOnce(
        new SmsApiError({
          message: 'Retirement blocked due to future appointments',
          code: 'RETIRE_CONFLICTS',
          statusCode: 409,
          details: {
            affectedAppointments: [
              {
                appointmentDate: '2026-12-28',
                startTime: '11:00',
                endTime: '12:00',
                customerName: 'Neha Sharma',
              },
            ],
          },
          isNetworkError: false,
          isTimeoutError: false,
          isAuthError: false,
          isForbidden: false,
          isRateLimited: false,
        }),
      )
      .mockResolvedValue({
        resource: { ...mockResource1, status: 'under_maintenance' },
      });

    const createBlockSpy = jest
      .spyOn(resourcesApi, 'createResourceBlock')
      .mockResolvedValue(mockBlock1);

    // 1. Resources Tab pagination & navigate
    const page2Res: ResourceRecord = {
      ...mockResource1,
      id: 'res-page-2',
      label: 'Chair 2',
    };
    const listResSpy = jest
      .spyOn(resourcesApi, 'fetchResources')
      .mockImplementation(async (params) => {
        if (params?.page === 2) {
          return {
            items: [page2Res],
            total: 11,
            page: 2,
            limit: 10,
            totalPages: 2,
            pagination: { hasNextPage: false, hasPreviousPage: true },
          };
        }
        return {
          items: [mockResource1],
          total: 11,
          page: 1,
          limit: 10,
          totalPages: 2,
          summary: { active: 11, under_maintenance: 0, retired: 0, total: 11 },
          pagination: { hasNextPage: true, hasPreviousPage: false },
        };
      });

    await renderWithProviders(
      <ResourcesWorkspaceScreen initialTab="instances" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId(`resource-card-${RES_1}`)).toBeTruthy();
    });

    await fireEvent(screen.getByTestId('resources-infinite-list'), 'endReached');
    await waitFor(() => {
      expect(listResSpy).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 10 }),
        ORG_ID,
      );
      expect(screen.getByTestId('resource-card-res-page-2')).toBeTruthy();
    });

    // 2. Availability Timeline & Recurring Ongoing Block
    await renderWithProviders(
      <ResourcesWorkspaceScreen initialTab="availability" />,
    );
    await waitFor(() => {
      expect(screen.getByTestId(`timeline-free-${RES_1}-9`)).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId(`timeline-free-${RES_1}-9`));
    await waitFor(() => {
      expect(screen.getByTestId('resource-block-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('block-recurring-checkbox'));
    await waitFor(() => {
      expect(screen.getByTestId('block-ongoing-warning')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('resource-block-submit-btn'));
    await waitFor(() => {
      expect(createBlockSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          resourceId: RES_1,
          branchId: BRANCH_MAIN,
          startTime: '09:00',
          endTime: '10:00',
          isRecurring: true,
          recurrenceEndDate: null,
        }),
        ORG_ID,
      );
    });

    // 3. Maintenance Complete -> Reactivation Confirmation & Retire conflict modal on ResourceDetailScreen
    const maintStatusSpy = jest
      .spyOn(resourcesApi, 'updateMaintenanceStatus')
      .mockResolvedValue({
        maintenanceLog: { ...mockMaint1, status: 'completed' },
        requiresReactivationConfirmation: true,
      });

    await renderWithProviders(<ResourceDetailScreen initialTab="maintenance" />);
    await waitFor(() => {
      expect(screen.getByTestId(`detail-maint-row-${MAINT_1}`)).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId(`detail-complete-maint-${MAINT_1}`));
    await waitFor(() => {
      expect(maintStatusSpy).toHaveBeenCalledWith(
        MAINT_1,
        expect.objectContaining({ status: 'completed' }),
        ORG_ID,
      );
      expect(
        screen.getByTestId('detail-reactivate-resource-dialog'),
      ).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('Set Active'));
    await waitFor(() => {
      expect(maintStatusSpy).toHaveBeenCalledWith(
        MAINT_1,
        expect.objectContaining({ status: 'completed', reactivateResource: true }),
        ORG_ID,
      );
    });

    // Retire conflict modal check
    await fireEvent.press(screen.getByTestId('resource-detail-status-select'));
    await fireEvent.press(screen.getByText('Retired'));
    await waitFor(() => {
      expect(screen.getByTestId('detail-retire-resource-modal')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('detail-confirm-retire-btn'));
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalled();
      expect(
        screen.getByText(/Future appointments must be reassigned first/),
      ).toBeTruthy();
    });
  });
});
